require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');

const PORT = process.env.PORT || 3000;

sequelize.sync()
  .then(() => {
    console.log('✅ Tabelas sincronizadas no MySQL!');
    app.listen(PORT, () => console.log(`🚀 Servidor rodando em http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('❌ Erro ao sincronizar banco:', err.message);
  });