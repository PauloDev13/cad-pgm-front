(function(window) {
  window.__env = window.__env || {};
  // window.__env.apiUrl = 'http://localhost:8081';
  // window.__env.apiUrl = window.location.origin;
  
  // Identifica o ambiente de desenvolvimento Angular
  const isDevelopment = window.location.port === '4200';

  // Define a URL da API conforme o ambiente
  window.__env.apiUrl = isDevelopment
    ? 'http://localhost:8081'
    : window.location.origin;
})(this);
