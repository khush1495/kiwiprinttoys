var mysql = require('mysql');
var conn = mysql.createConnection({
	host: 'localhost', 
	user: 'root',      
	password: '',    
	database: 'kiwiprinttoys'
}); 

conn.connect(function(err) {
	if (err) throw err;
	console.log('Database is connected successfully !');


var sql = `
    CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      prefName VARCHAR(100) NOT NULL,
      email VARCHAR(100) NOT NULL,
      product VARCHAR(255) NOT NULL,
      quantity INT NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  conn.query(sql, function (err, result) {
    if (err) throw err;
    console.log("Orders table ready!");
  });
});

module.exports = conn;