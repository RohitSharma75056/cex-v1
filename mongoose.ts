import mongoose from "mongoose";

mongoose.connect(
  "mongodb+srv://rohitkumar0000d_db_user:rohitcreeddb@myapps.pg4vxvy.mongodb.net/cex-v1",
);

const portfolioschema = new mongoose.Schema({
  userid: String,
  quantity: Number,
  lockshare:Number,
  stockname: String,
});
const stockschema = new mongoose.Schema({
  stockname: String,
  stockprice: Number,
});
const accountschema = new mongoose.Schema({
  accountname: String,
  accountid: String,
  accountlock:Number,
  accountbalance: {
    type: Number,
    default: 0,
  },
});
const memberschema = new mongoose.Schema({
  username: String,
  password: String,
});

const ordersschema = new mongoose.Schema({
  userid: String,
  price: Number,
  side: { type: String, default: 0 },
  quantity: Number,
  stockname: String,
  status: {
    type: String,
    default: "OPEN",
  },
});
export let usersportfolio = mongoose.model("users", portfolioschema);
export let stocks = mongoose.model("stocks", stockschema);
export let accounts = mongoose.model("accounts", accountschema);
export let members = mongoose.model("members", memberschema);
export let ordercollection = mongoose.model("ordercollection", ordersschema);
