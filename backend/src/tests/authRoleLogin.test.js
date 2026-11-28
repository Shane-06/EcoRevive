const request = require('supertest');
const app = require('../app');
const userRepository = require('../repositories/user.repository');
const { hashPassword } = require('../utils/password');
const { verifyToken } = require('../utils/jwt');

jest.mock('../repositories/user.repository');

describe('POST /api/v1/auth/login with a selected role', () => {
  const endpoint = '/api/v1/auth/login';
  const credentials = { email: 'account@ecorevive.test', password: 'TestPassword123!' };
  const account = { id: 'role-test-user', email: credentials.email, name: 'Role Test', role: 'contributor' };
  let passwordHash;

  beforeAll(async () => {
    passwordHash = await hashPassword(credentials.password);
  });

  beforeEach(() => {
    userRepository.findByEmail.mockReset().mockResolvedValue({ ...account, password_hash: passwordHash });
  });

  it.each(['contributor', 'caretaker', 'admin'])('authenticates a matching %s account', async (role) => {
    userRepository.findByEmail.mockResolvedValueOnce({ ...account, role, password_hash: passwordHash });

    const response = await request(app).post(endpoint).send({ ...credentials, role });

    expect(response.statusCode).toBe(200);
    expect(response.body.data.user.role).toBe(role);
    expect(verifyToken(response.body.data.token)).toMatchObject({ id: account.id, role });
  });

  it('issues no token when the verified account belongs to another role', async () => {
    const response = await request(app).post(endpoint).send({ ...credentials, role: 'admin' });

    expect(response.statusCode).toBe(401);
    expect(response.body.error.code).toBe('LOGIN_ROLE_MISMATCH');
    expect(response.body.data).toBeUndefined();
  });

  it('preserves the generic credentials error before checking for a role mismatch', async () => {
    const response = await request(app).post(endpoint).send({ ...credentials, password: 'wrong-password', role: 'admin' });

    expect(response.statusCode).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password');
    expect(response.body.data).toBeUndefined();
  });

  it('rejects an unsupported selection before looking up an account', async () => {
    const response = await request(app).post(endpoint).send({ ...credentials, role: 'moderator' });

    expect(response.statusCode).toBe(400);
    expect(userRepository.findByEmail).not.toHaveBeenCalled();
  });

  it('continues accepting credentials from clients that omit the role', async () => {
    const response = await request(app).post(endpoint).send(credentials);

    expect(response.statusCode).toBe(200);
    expect(verifyToken(response.body.data.token)).toMatchObject({ id: account.id, role: account.role });
  });
});
