document.addEventListener('DOMContentLoaded', function() {
  const post = document.querySelector('.post');
  post.addEventListener('mouseover', function() {
    this.style.boxShadow = '0 0 10px rgba(0, 0, 0, 0.5)';
  });
  post.addEventListener('mouseout', function() {
    this.style.boxShadow = '0 0 10px rgba(0, 0, 0, 0.1)';
  });
});