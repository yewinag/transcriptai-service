import { LoginThrottle, MAX_FAILURES, WINDOW_MS } from './login-throttle.js';

describe('LoginThrottle', () => {
  const fill = (throttle: LoginThrottle) => {
    for (let i = 0; i < MAX_FAILURES; i++) throttle.attempt('a@b.co', 0);
  };

  it('refuses an email after too many attempts, but no other email', () => {
    const throttle = new LoginThrottle();
    fill(throttle);

    expect(() => throttle.attempt('a@b.co', 1)).toThrow('Too many attempts');
    expect(() => throttle.attempt('c@d.co', 1)).not.toThrow();
  });

  it('allows attempts again after the window or a success', () => {
    const throttle = new LoginThrottle();
    fill(throttle);
    expect(() => throttle.attempt('a@b.co', WINDOW_MS)).not.toThrow();

    fill(new LoginThrottle());
    throttle.clear('a@b.co');
    expect(() => fill(throttle)).not.toThrow();
  });
});
