const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('../utils/passwords');
const { sendEmail } = require('../utils/mailer');
const Teacher = require('../models/Teacher');
const Course = require('../models/Course');
test('passwords are salted and verified without plaintext', () => {
  const one = hashPassword('synthetic-test-pass');
  const two = hashPassword('synthetic-test-pass');
  assert.notEqual(one, two);
  assert(!one.includes('synthetic-test-pass'));
  assert(verifyPassword('synthetic-test-pass', one));
  assert(!verifyPassword('incorrect', one));
  assert(!verifyPassword('synthetic-test-pass', 'malformed'));
});
test('mail transport cannot dispatch messages', async () => {
  assert.deepEqual(await sendEmail({to:'demo@example.test'}), {messageId:'local-demo'});
});
test('synthetic record validation', async () => {
  const teacher = new Teacher({fullName:'Demo Teacher',email:'teacher@example.test',password:hashPassword('local-pass')});
  await teacher.validate();
  const invalid = new Teacher({fullName:'Demo Teacher',email:'teacher@example.invalid',password:'local-pass'});
  await assert.rejects(invalid.validate());
  const course = new Course({courseName:'Demo Course',teacherEmail:'teacher@example.test',students:[{rollNo:'99F-0001'}]});
  await course.validate();
  const invalidCourse = new Course({courseName:'Demo Course',teacherEmail:'teacher@example.test',students:[{rollNo:'ABC'}]});
  await assert.rejects(invalidCourse.validate());
});
test('server root and rejected database configuration do not connect externally', async () => {
  delete process.env.MONGO_URI;
  const app = require('../server');
  const server = app.listen(0,'127.0.0.1');
  try {
    await new Promise((done,reject)=>{server.once('listening',done);server.once('error',reject)});
    const base = 'http://127.0.0.1:'+server.address().port;
    const root = await fetch(base);
    assert.equal(root.status,200);
    const denied = await fetch(base+'/api/admin/teachers');
    assert.equal(denied.status,503);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});
