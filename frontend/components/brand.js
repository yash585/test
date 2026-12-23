/* Brand: the arcade wordmark. Letters follow the foreground colour, the signal bars use the primary colour. */
(function () {
  function Brand() {
    return '<div class="brand"><svg class="brand__logo" viewBox="0 -54 587 154" role="img" aria-label="arcade" xmlns="http://www.w3.org/2000/svg">'
      + '<g class="brand__letters" fill="none" stroke-width="20" stroke-linecap="round" stroke-linejoin="round">'
      + '<circle cx="50" cy="50" r="40"></circle><path d="M90 50V90"></path><path d="M127.7 10V90"></path><path d="M127.7 50A40 40 0 0 1 167.7 10"></path>'
      + '<path d="M249.98 21.72A40 40 0 1 0 249.98 78.28"></path><circle cx="312.2" cy="50" r="40"></circle><path d="M352.2 50V90"></path>'
      + '<circle cx="423.7" cy="50" r="40"></circle><path d="M463.7 -30V90"></path><path d="M497 50H577"></path><path d="M577 50A40 40 0 1 0 566.73 76.77"></path></g>'
      + '<g class="brand__signal" fill="none" stroke-width="20" stroke-linecap="round" stroke-linejoin="round">'
      + '<path d="M277.69 -7.43A67 67 0 0 1 346.71 -7.43"></path><path d="M263.79 -30.57A94 94 0 0 1 360.61 -30.57"></path></g></svg></div>';
  }

  window.Arcade.components.Brand = Brand;
})();
