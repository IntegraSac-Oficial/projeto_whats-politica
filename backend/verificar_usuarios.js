const { Sequelize } = require('sequelize');

const sequelize = new Sequelize({
  dialect: 'postgres',
  host: 'localhost',
  port: 5432,
  database: 'onticket',
  username: 'onticket',
  password: '123456',
  logging: false
});

async function verificarUsuarios() {
  try {
    const users = await sequelize.query(`
      SELECT email, name, profile 
      FROM "Users" 
      WHERE "profile" = 'admin' 
      LIMIT 5
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log('Usuários admin encontrados:', users);
    
    if (users.length === 0) {
      console.log('Nenhum usuário admin encontrado. Verificando todos os usuários...');
      
      const allUsers = await sequelize.query(`
        SELECT email, name, profile 
        FROM "Users" 
        LIMIT 10
      `, { type: Sequelize.QueryTypes.SELECT });
      
      console.log('Todos os usuários:', allUsers);
    }
    
  } catch (error) {
    console.error('Erro:', error.message);
  } finally {
    await sequelize.close();
  }
}

verificarUsuarios();