if (typeof window !== 'undefined') {
  throw new Error('this module should only be called on the server');
}
