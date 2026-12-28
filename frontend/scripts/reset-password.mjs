/**
 * Quên mật khẩu quản trị: npm run admin:password
 *
 * Gõ mật khẩu mới ở máy, script copy một câu SQL chỉ chứa bản băm. Dán câu đó vào
 * Neon → SQL Editor rồi Run. Không cần chuỗi kết nối database.
 */
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import bcrypt from 'bcryptjs';

const silent = new Writable({ write: (_chunk, _enc, done) => done() });
const rl = createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
rl.on('SIGINT', () => process.exit(130));

async function askHidden(label) {
  process.stdout.write(label);
  const { value = '' } = await lines.next();
  process.stdout.write('\n');
  return value;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const password = await askHidden('Mật khẩu mới (từ 8 ký tự, gõ sẽ không hiện chữ): ');
if (password.length < 8) fail('Mật khẩu phải từ 8 ký tự. Chạy lại lệnh nhé.');
if (bcrypt.truncates(password)) fail('Mật khẩu dài quá, tối đa 72 ký tự không dấu.');
if ((await askHidden('Gõ lại lần nữa: ')) !== password) fail('Hai lần gõ không giống nhau. Chạy lại lệnh nhé.');
rl.close();

const hash = await bcrypt.hash(password, 10);
// Chỉ đổi khi có đúng một tài khoản ADMIN, để không lỡ tay đổi của người khác.
const sql = `update users set password_hash = '${hash}', updated_at = now()
where role = 'ADMIN' and (select count(*) from users where role = 'ADMIN') = 1
returning email;`;

const copy = { win32: ['clip'], darwin: ['pbcopy'] }[process.platform] ?? ['xclip', '-selection', 'clipboard'];
const { status } = spawnSync(copy[0], copy.slice(1), { input: sql });
if (status !== 0) fail('Không copy được vào bộ nhớ tạm.');
console.log('Đã copy. Dán vào Neon → SQL Editor rồi bấm Run. Kết quả hiện ra là email để đăng nhập.');
