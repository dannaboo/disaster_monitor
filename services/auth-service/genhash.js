const bcrypt = require('bcrypt');

async function main() {
  const hash = await bcrypt.hash('Admin1234!', 10);
  console.log('Hash generado:');
  console.log(hash);
}

main();