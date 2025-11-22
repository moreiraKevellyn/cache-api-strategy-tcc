module.exports = {
  // Produtos populares (sempre os mesmos 100)
  getHotProduct: function(context, events, done) {
    const hotProducts = [
      1, 5, 10, 15, 20, 25, 30, 35, 40, 45,
      50, 100, 150, 200, 250, 300, 350, 400, 450, 500,
      1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500,
      6000, 6500, 7000, 7500, 8000, 8500, 9000, 9500, 10000, 10500,
      11000, 11500, 12000, 12500, 13000, 13500, 14000, 14500, 15000, 15500,
      16000, 16500, 17000, 17500, 18000, 18500, 19000, 19500, 20000, 20500,
      21000, 21500, 22000, 22500, 23000, 23500, 24000, 24500, 25000, 25500,
      26000, 26500, 27000, 27500, 28000, 28500, 29000, 29500, 30000, 30500,
      31000, 31500, 32000, 32500, 33000, 33500, 34000, 34500, 35000, 35500,
      36000, 36500, 37000, 37500, 38000, 38500, 39000, 39500, 40000
    ];
    
    context.vars.productId = hotProducts[Math.floor(Math.random() * hotProducts.length)];
    return done();
  },
  
  // Produtos aleatórios (cold data)
  getColdProduct: function(context, events, done) {
    context.vars.productId = Math.floor(Math.random() * 160000) + 40001;
    return done();
  }
};
