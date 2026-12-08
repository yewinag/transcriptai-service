import { parseCorsOrigins } from './app.setup.js';

describe('parseCorsOrigins', () => {
  it('defaults to the local frontend and the local admin site', () => {
    expect(parseCorsOrigins(undefined)).toEqual(['http://localhost:3000', 'http://localhost:5173']);
  });

  it('splits a comma-separated list and drops blanks', () => {
    expect(parseCorsOrigins(' https://a.example, ,https://b.example ')).toEqual(
      ['https://a.example', 'https://b.example'],
    );
  });
});
