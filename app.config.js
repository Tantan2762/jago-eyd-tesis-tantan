module.exports = () => {
  //   if (process.env.APP_ENV === "devedunex") {
  //     return require("./app.devedunex.json");
  //   } else if (process.env.APP_ENV === "devspada") {
  //     return require("./app.devspada.json");
  //   } else 
  if (process.env.APP_ENV === "prodspada") {
    return require("./app.prodspada.json");
  } else {
    return require("./app.devspada.json");
  }
};
