const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

module.exports = {
  async login(req, res) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: 'Email e senha são obrigatórios' });
      }

      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res.status(400).json({ message: 'Credenciais inválidas' });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(400).json({ message: 'Credenciais inválidas' });
      }

      const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
        expiresIn: '24h',
      });

      return res.status(200).json({ token });
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao gerar token' });
    }
  },

  async getById(req, res) {
    try {
      const user = await User.findByPk(req.params.id, {
        attributes: ['id', 'firstname', 'surname', 'email'],
      });
      if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });
      return res.status(200).json(user);
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao buscar usuário' });
    }
  },

  async create(req, res) {
    try {
      const { firstname, surname, email, password, confirmPassword } = req.body;
      if (!firstname || !surname || !email || !password || !confirmPassword) {
        return res.status(400).json({ message: 'Todos os campos são obrigatórios' });
      }
      if (password !== confirmPassword) {
        return res.status(400).json({ message: 'As senhas não conferem' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = await User.create({ firstname, surname, email, password: hashedPassword });

      return res.status(201).json({
        id: newUser.id,
        firstname: newUser.firstname,
        surname: newUser.surname,
        email: newUser.email,
      });
    } catch (error) {
      console.error('DETALHE DO ERRO AO CRIAR USUÁRIO:', error);
      return res.status(400).json({ message: 'Erro ao cadastrar usuário', detail: error.message });
    }

  },

  async update(req, res) {
    try {
      const { firstname, surname, email } = req.body;
      if (!firstname || !surname || !email) {
        return res.status(400).json({ message: 'Dados incompletos' });
      }

      const user = await User.findByPk(req.params.id);
      if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });

      await user.update({ firstname, surname, email });
      return res.status(204).send();
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao atualizar usuário' });
    }
  },

  async delete(req, res) {
    try {
      const user = await User.findByPk(req.params.id);
      if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });

      await user.destroy();
      return res.status(204).send();
    } catch (error) {
      return res.status(400).json({ message: 'Erro ao deletar usuário' });
    }
  },
};