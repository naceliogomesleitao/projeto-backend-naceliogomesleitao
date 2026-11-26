require('dotenv').config();
const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');

let token = '';
let userId = 0;
let categoryId = 0;
let productId = 0;

beforeAll(async () => {
  await sequelize.authenticate();
});

afterAll(async () => {
  await sequelize.close();
});


describe('Testes E2E - API Drip Store', () => {
  const testEmail = `teste_${Date.now()}@mail.com`;

  test('1. POST /v1/user - Deve cadastrar um usuário (201)', async () => {
    const res = await request(app).post('/v1/user').send({
      firstname: 'João',
      surname: 'Silva',
      email: testEmail,
      password: '123@123',
      confirmPassword: '123@123',
    });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');
    userId = res.body.id;
  });

  test('2. POST /v1/user/token - Deve gerar o token JWT (200)', async () => {
    const res = await request(app).post('/v1/user/token').send({
      email: testEmail,
      password: '123@123',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
    token = res.body.token;
  });

  test('3. GET /v1/user/:id - Deve retornar o usuário criado (200)', async () => {
    const res = await request(app).get(`/v1/user/${userId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.email).toBe(testEmail);
  });

  test('4. POST /v1/category - Deve bloquear sem token (401)', async () => {
    const res = await request(app).post('/v1/category').send({
      name: 'Tênis',
      slug: 'tenis',
    });
    expect(res.statusCode).toBe(401);
  });

  test('5. POST /v1/category - Deve criar categoria com token (201)', async () => {
    const res = await request(app)
      .post('/v1/category')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Tênis',
        slug: 'tenis',
        use_in_menu: true,
      });
    expect(res.statusCode).toBe(201);
    categoryId = res.body.id;
  });

  test('6. GET /v1/category/search - Deve listar categorias (200)', async () => {
    const res = await request(app).get('/v1/category/search?limit=-1');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('7. POST /v1/product - Deve criar produto completo com imagens e opções (201)', async () => {
    const res = await request(app)
      .post('/v1/product')
      .set('Authorization', `Bearer ${token}`)
      .send({
        enabled: true,
        name: 'Tênis Nike Air',
        slug: 'tenis-nike-air',
        stock: 15,
        description: 'Tênis esportivo confortável',
        price: 299.9,
        price_with_discount: 249.9,
        category_ids: [categoryId],
        images: [{ type: 'image/png', content: 'https://store.com' }],
        options: [
          { title: 'Tamanho', shape: 'square', radius: '4px', type: 'text', value: ['39', '40', '41'] },
        ],
      });
    expect(res.statusCode).toBe(201);
    productId = res.body.id;
  });

  test('8. GET /v1/product/search - Deve filtrar produto pelo termo match (200)', async () => {
    const res = await request(app).get('/v1/product/search?match=Nike');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test('9. Limpeza (DELETE produto, categoria e usuário - 204)', async () => {
    const delProd = await request(app)
      .delete(`/v1/product/${productId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delProd.statusCode).toBe(204);

    const delCat = await request(app)
      .delete(`/v1/category/${categoryId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delCat.statusCode).toBe(204);

    const delUser = await request(app)
      .delete(`/v1/user/${userId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delUser.statusCode).toBe(204);
  });
});
