const axios = require('axios');
const fs = require('fs');

axios.post('http://localhost:8080/api/auth/login', {
  username: 'admin',
  password: '123'
})
.then(res => {
  fs.writeFileSync('login_res_node.json', JSON.stringify(res.data, null, 2), 'utf8');
  console.log('Success');
})
.catch(err => {
  console.error(err.message);
});
