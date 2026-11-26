const { Category } = require('../models');

module.exports = {
  // GET /v1/category/search
  async search(req, res) {
    try {
      const limit = req.query.limit !== undefined ? parseInt(req.query.limit, 10) : 12;
      const page = req.query.page !== undefined ? parseInt(req.query.page, 10) : 1;
      const { fields, use_in_menu } = req.query;

      if (isNaN(limit) || isNaN(page) || (limit !== -1 && limit <= 0) || page <= 0) {
        return res.status(400).json({ message: 'Parâmetros limit ou page inválidos' });
      }

      const queryOptions = { where: {} };

      // Filtro use_in_menu
      if (use_in_menu !== undefined) {
        queryOptions.where.use_in_menu = use_in_menu === 'true' || use_in_menu === '1';
      }

      // Filtro fields (campos específicos)
      if (fields) {
        const validFields = ['id', 'name', 'slug', 'use_in_menu'];
        const requestedFields = fields.split(',').map((f) => f.trim());
        const invalid = requestedFields.some((f) => !validFields.includes(f));
        if (invalid) {
          return res.status(400).json({ message: 'Campos inválidos em fields' });
        }
        queryOptions.attributes = requestedFields;
      } else {
        queryOptions.attributes = ['id', 'name', 'slug', 'use_in_menu'];
      }

      // Paginação (se limit !== -1)
      if (limit !== -1) {
        queryOptions.limit = limit;
        queryOptions.offset = (page - 1) * limit;
      }

      const { count, rows } = await Category.findAndCountAll(queryOptions);

      return res.status(200).json({
        data: rows,
        total: count,
        limit,
        page: limit === -1 ? 1 : page,
      });
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao buscar categorias', error: error.message });
    }
  },

  // GET /v1/category/:id
  async getById(req, res) {
    try {
      const category = await Category.findByPk(req.params.id, {
        attributes: ['id', 'name', 'slug', 'use_in_menu'],
      });
      if (!category) {
        return res.status(404).json({ message: 'Categoria não encontrada' });
      }
      return res.status(200).json(category);
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao buscar categoria' });
    }
  },

  // POST /v1/category
  async create(req, res) {
    try {
      const { name, slug, use_in_menu } = req.body;
      if (!name || !slug) {
        return res.status(400).json({ message: 'Name e slug são obrigatórios' });
      }

      const category = await Category.create({
        name,
        slug,
        use_in_menu: use_in_menu !== undefined ? Boolean(use_in_menu) : false,
      });

      return res.status(201).json({
        id: category.id,
        name: category.name,
        slug: category.slug,
        use_in_menu: category.use_in_menu,
      });
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao criar categoria' });
    }
  },

  // PUT /v1/category/:id
  async update(req, res) {
    try {
      const { name, slug, use_in_menu } = req.body;
      if (!name || !slug) {
        return res.status(400).json({ message: 'Name e slug são obrigatórios' });
      }

      const category = await Category.findByPk(req.params.id);
      if (!category) {
        return res.status(404).json({ message: 'Categoria não encontrada' });
      }

      await category.update({
        name,
        slug,
        use_in_menu: use_in_menu !== undefined ? Boolean(use_in_menu) : category.use_in_menu,
      });

      return res.status(204).send();
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao atualizar categoria' });
    }
  },

  // DELETE /v1/category/:id
  async delete(req, res) {
    try {
      const category = await Category.findByPk(req.params.id);
      if (!category) {
        return res.status(404).json({ message: 'Categoria não encontrada' });
      }

      await category.destroy();
      return res.status(204).send();
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao deletar categoria' });
    }
  },
};
