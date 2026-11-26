const { Op } = require('sequelize');
const { sequelize, Product, Category, ProductImage, ProductOption } = require('../models');

// Formata o objeto do produto no padrão exato exigido pela API
function formatProduct(product, fields = null) {
  const plain = product.get({ plain: true });

  const formatted = {
    id: plain.id,
    enabled: Boolean(plain.enabled),
    name: plain.name,
    slug: plain.slug,
    stock: plain.stock,
    description: plain.description,
    price: plain.price,
    price_with_discount: plain.price_with_discount,
    category_ids: plain.categories ? plain.categories.map((c) => c.id) : [],
    images: plain.images
      ? plain.images.map((img) => ({ id: img.id, content: img.path }))
      : [],
    options: plain.options
      ? plain.options.map((opt) => ({
          id: opt.id,
          title: opt.title,
          shape: opt.shape,
          radius: opt.radius,
          type: opt.type,
          values: opt.values ? opt.values.split(',') : [],
        }))
      : [],
  };

  if (fields) {
    const requested = fields.split(',').map((f) => f.trim());
    const filtered = {};
    requested.forEach((key) => {
      if (key in formatted) filtered[key] = formatted[key];
    });
    return filtered;
  }

  return formatted;
}

module.exports = {
  // GET /v1/product/search
  async search(req, res) {
    try {
      const limit = req.query.limit !== undefined ? parseInt(req.query.limit, 10) : 12;
      const page = req.query.page !== undefined ? parseInt(req.query.page, 10) : 1;
      const { fields, match, category_ids, option } = req.query;
      const priceRange = req.query['price-range'];

      if (isNaN(limit) || isNaN(page) || (limit !== -1 && limit <= 0) || page <= 0) {
        return res.status(400).json({ message: 'Parâmetros limit ou page inválidos' });
      }

      const where = {};

      if (match) {
        where[Op.or] = [
          { name: { [Op.like]: `%${match}%` } },
          { description: { [Op.like]: `%${match}%` } },
        ];
      }

      if (priceRange) {
        const [min, max] = priceRange.split('-').map(Number);
        if (!isNaN(min) && !isNaN(max)) {
          where.price = { [Op.between]: [min, max] };
        }
      }

      const include = [
        { model: ProductImage, as: 'images', attributes: ['id', 'path'] },
        { model: ProductOption, as: 'options' },
        { model: Category, as: 'categories', attributes: ['id'], through: { attributes: [] } },
      ];

      if (category_ids) {
        const ids = category_ids.split(',').map(Number);
        include[2].where = { id: { [Op.in]: ids } };
      }

      if (option && typeof option === 'object') {
        const optionConditions = Object.entries(option).map(([optId, valStr]) => {
          const vals = valStr.split(',').map((v) => v.trim());
          return {
            id: Number(optId),
            [Op.or]: vals.map((v) => ({ values: { [Op.like]: `%${v}%` } })),
          };
        });
        include[1].where = { [Op.or]: optionConditions };
      }

      const queryOptions = { where, include, distinct: true };
      if (limit !== -1) {
        queryOptions.limit = limit;
        queryOptions.offset = (page - 1) * limit;
      }

      const { count, rows } = await Product.findAndCountAll(queryOptions);

      return res.status(200).json({
        data: rows.map((p) => formatProduct(p, fields)),
        total: count,
        limit,
        page: limit === -1 ? 1 : page,
      });
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao buscar produtos', error: error.message });
    }
  },

  // GET /v1/product/:id
  async getById(req, res) {
    try {
      const product = await Product.findByPk(req.params.id, {
        include: [
          { model: ProductImage, as: 'images', attributes: ['id', 'path'] },
          { model: ProductOption, as: 'options' },
          { model: Category, as: 'categories', attributes: ['id'], through: { attributes: [] } },
        ],
      });

      if (!product) {
        return res.status(404).json({ message: 'Produto não encontrado' });
      }

      return res.status(200).json(formatProduct(product));
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao buscar produto' });
    }
  },
  // POST /v1/product
  async create(req, res) {
    const transaction = await sequelize.transaction();
    try {
      const {
        enabled,
        name,
        slug,
        stock,
        description,
        price,
        price_with_discount,
        category_ids,
        images,
        options,
      } = req.body;

      if (!name || !slug || price === undefined || price_with_discount === undefined) {
        await transaction.rollback();
        return res.status(400).json({ message: 'Campos obrigatórios faltando' });
      }

      const product = await Product.create(
        {
          enabled: enabled !== undefined ? Boolean(enabled) : false,
          name,
          slug,
          stock: stock || 0,
          description: description || null,
          price,
          price_with_discount,
        },
        { transaction }
      );

      if (Array.isArray(category_ids) && category_ids.length > 0) {
        await product.setCategories(category_ids, { transaction });
      }

      if (Array.isArray(images) && images.length > 0) {
        const imageRecords = images.map((img) => ({
          product_id: product.id,
          enabled: true,
          path: img.content,
        }));
        await ProductImage.bulkCreate(imageRecords, { transaction });
      }

      if (Array.isArray(options) && options.length > 0) {
        const optionRecords = options.map((opt) => {
          const rawValues = opt.values || opt.value || [];
          const valuesStr = Array.isArray(rawValues) ? rawValues.join(',') : String(rawValues);
          const radiusNum = opt.radius ? parseInt(String(opt.radius).replace('px', ''), 10) : 0;

          return {
            product_id: product.id,
            title: opt.title,
            shape: opt.shape ? opt.shape.trim() : 'square',
            radius: isNaN(radiusNum) ? 0 : radiusNum,
            type: opt.type ? opt.type.trim() : 'text',
            values: valuesStr,
          };
        });
        await ProductOption.bulkCreate(optionRecords, { transaction });
      }

      await transaction.commit();

      const createdProduct = await Product.findByPk(product.id, {
        include: [
          { model: ProductImage, as: 'images', attributes: ['id', 'path'] },
          { model: ProductOption, as: 'options' },
          { model: Category, as: 'categories', attributes: ['id'], through: { attributes: [] } },
        ],
      });

      return res.status(201).json(formatProduct(createdProduct));
    } catch (error) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Erro ao criar produto', error: error.message });
    }
  },

  // PUT /v1/product/:id
  async update(req, res) {
    const transaction = await sequelize.transaction();
    try {
      const product = await Product.findByPk(req.params.id);
      if (!product) {
        await transaction.rollback();
        return res.status(404).json({ message: 'Produto não encontrado' });
      }

      const {
        enabled,
        name,
        slug,
        stock,
        description,
        price,
        price_with_discount,
        category_ids,
        images,
        options,
      } = req.body;

      await product.update(
        {
          enabled: enabled !== undefined ? Boolean(enabled) : product.enabled,
          name: name ?? product.name,
          slug: slug ?? product.slug,
          stock: stock ?? product.stock,
          description: description ?? product.description,
          price: price ?? product.price,
          price_with_discount: price_with_discount ?? product.price_with_discount,
        },
        { transaction }
      );

      if (Array.isArray(category_ids)) {
        await product.setCategories(category_ids, { transaction });
      }

      if (Array.isArray(images)) {
        for (const img of images) {
          if (img.id && img.deleted) {
            await ProductImage.destroy({ where: { id: img.id, product_id: product.id }, transaction });
          } else if (img.id && img.content) {
            await ProductImage.update(
              { path: img.content },
              { where: { id: img.id, product_id: product.id }, transaction }
            );
          } else if (!img.id && img.content) {
            await ProductImage.create(
              { product_id: product.id, enabled: true, path: img.content },
              { transaction }
            );
          }
        }
      }

      if (Array.isArray(options)) {
        for (const opt of options) {
          if (opt.id && opt.deleted) {
            await ProductOption.destroy({ where: { id: opt.id, product_id: product.id }, transaction });
          } else {
            const rawValues = opt.values || opt.value;
            const valuesStr =
              rawValues !== undefined
                ? Array.isArray(rawValues)
                  ? rawValues.join(',')
                  : String(rawValues)
                : undefined;
            const radiusNum =
              opt.radius !== undefined ? parseInt(String(opt.radius).replace('px', ''), 10) : undefined;

            if (opt.id) {
              const updateData = {};
              if (opt.title !== undefined) updateData.title = opt.title;
              if (opt.shape !== undefined) updateData.shape = opt.shape.trim();
              if (radiusNum !== undefined && !isNaN(radiusNum)) updateData.radius = radiusNum;
              if (opt.type !== undefined) updateData.type = opt.type.trim();
              if (valuesStr !== undefined) updateData.values = valuesStr;

              await ProductOption.update(updateData, {
                where: { id: opt.id, product_id: product.id },
                transaction,
              });
            } else {
              await ProductOption.create(
                {
                  product_id: product.id,
                  title: opt.title,
                  shape: opt.shape ? opt.shape.trim() : 'square',
                  radius: radiusNum && !isNaN(radiusNum) ? radiusNum : 0,
                  type: opt.type ? opt.type.trim() : 'text',
                  values: valuesStr || '',
                },
                { transaction }
              );
            }
          }
        }
      }

      await transaction.commit();
      return res.status(204).send();
    } catch (error) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Erro ao atualizar produto', error: error.message });
    }
  },

  // DELETE /v1/product/:id
  async delete(req, res) {
    try {
      const product = await Product.findByPk(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Produto não encontrado' });
      }

      await product.destroy();
      return res.status(204).send();
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao deletar produto' });
    }
  },
};
