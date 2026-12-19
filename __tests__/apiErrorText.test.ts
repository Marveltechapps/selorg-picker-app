import { apiErrorText } from '../src/utils/apiErrorText';

describe('apiErrorText', () => {
  it('replaces an nginx 502 page with a short message', () => {
    const html =
      '<html><head><title>502 Bad Gateway</title></head><body><center><h1>502 Bad Gateway</h1></center><hr><center>nginx/1.28.3 (Ubuntu)</center></body></html>';
    expect(apiErrorText(html, 'HTTP 502')).toBe('The server is unavailable. Please try again.');
  });

  it('keeps a normal API message', () => {
    expect(apiErrorText('No picker account found for this number.', 'HTTP 404')).toBe(
      'No picker account found for this number.',
    );
  });

  it('uses the fallback when the body is empty', () => {
    expect(apiErrorText('   ', 'HTTP 502')).toBe('HTTP 502');
  });
});