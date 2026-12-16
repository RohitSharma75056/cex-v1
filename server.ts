import {
  usersportfolio,
  stocks,
  accounts,
  members,
  ordercollection,
} from "./mongoose.ts";
import express, { response } from "express";
import z from "zod";
import jwt from "jsonwebtoken";

let app = express();
app.use(express.json());

app.post("/signin", async (request, response) => {
  let username = request.body.username;
  let password = request.body.password;
  let findmember = await members.findOne({
    username: username,
  });
  if (findmember) {
    let token = jwt.sign({ username }, "thisisthekey");
    response.json({
      message: "user is signin",
      token: token,
    });
    return;
  }
  response.json({
    message: "user not found please signup",
  });
  return;
});

app.post("/signup", async (request, response) => {
  let username = request.body.username;
  let password = request.body.password;
  if (!username || !password) {
    response.json({ message: "username not found" });
    return;
  }
  let findmember = await members.findOne({
    username: username,
  });

  if (findmember) {
    response.json({
      message: "user already exists",
    });
    return;
  }

  let user = await members.create({
    username: username,
    password: password,
  });

  let token = jwt.sign({ username }, "thisisthekey");
  response.json({
    message: "member created",
    token: token,
    id: user._id,
  });
  return;
});

app.post("/buystocks", async (request, response) => {
  let userid = request.body.userid;
  let quantity = request.body.quantity;
  let stock = request.body.stockname;

  let finduser = await accounts.findOne({ accountid: userid });
  let findstock = await stocks.findOne({ stockname: stock });

  if (!finduser || !findstock) {
    response.json({
      message:
        "user not exists please signed up first or stock not present yet",
    });
    console.log("userid is wrong");
    return;
  }

  let total = quantity * (findstock?.stockprice ?? 0);
  console.log("total is" + total);
  console.log("quantity is" + quantity);

  if ((finduser?.accountbalance ?? 0) >= total) {
    let finduser = await usersportfolio.findOne({
      userid: userid,
    });
    if (!finduser) {
      await usersportfolio.create({
        userid: userid,
        stockname: stock,
        quantity: quantity,
      });
      await accounts.findOneAndUpdate(
        { accountid: userid },
        { $inc: { accountbalance: -total } },
        { new: true },
      );
      response.json({
        message: "portfolio is created",
      });
      return;
    }

    if (finduser) {
      let updatedportfolio = await usersportfolio.findOneAndUpdate(
        { userid: userid, stockname: stock },
        { $inc: { quantity: +quantity } },
        { upsert: true, new: true },
      );
      await accounts.findOneAndUpdate(
        { accountid: userid },
        { $inc: { accountbalance: -total } },
        { new: true },
      );
      response.json({
        message: "portfolio is updated",
        updatedportfolio,
      });
      return;
    }
  } else {
    response.json({
      message: "YOUR BALANCE IS NOT ENOUGH",
    });
    return;
  }
});

//DONE
app.post("/createstock", async (request, response) => {
  await stocks.create({
    stockname: request.body.stockname,
    stockprice: request.body.stockprice,
  });
  response.json({
    message: "stock is created",
  });
  return;
});

app.post("/deposite", async function (request, response) {
  let userid = request.body.userid;
  let amount = request.body.amount;

  if (!userid || !amount) {
    response.json({ message: "userid not found" });
    return;
  }

  let finduser = await members.findOne({
    _id: userid,
  });

  if (!finduser) {
    response.json({
      message: "user not found",
    });
    return;
  }

  let findone = await accounts.findOne({
    accountid: userid,
  });

  if (!findone) {
    let usercreate = await accounts.create({
      accountid: userid,
      accountbalance: amount,
    });
    response.json({
      message: "user account not found so creataing it account",
      usercreate,
    });
    return;
  }

  if (findone) {
    let useraccount = await accounts.findOneAndUpdate(
      { accountid: userid },
      { $inc: { accountbalance: amount } },
      { new: true },
    );
    response.json({
      message: "user amount updated",
      useraccount,
    });
    return;
  }
});

app.post("/sellstocks", async function (request, response) {
  let userid = request.body.userid;
  let stock = request.body.stockname;
  let quantity = request.body.quantity;
  if (!quantity || !stock || !userid) {
    response.send("please fill all the filled");
    return;
  }
  let findmember = await members.findOne({
    _id: userid,
  });
  console.log(findmember);
  if (!findmember) {
    response.json({
      message: "user not found with this id",
    });
    return;
  }
  if (findmember) {
    let findstock = await stocks.findOne({ stockname: stock });
    let userpotfol = await usersportfolio.findOneAndUpdate(
      { userid: userid, stockname: stock, quantity: { $gte: quantity } },
      { $inc: { quantity: -quantity } },
      { new: true },
    );
    if (!userpotfol) {
      response.json({ message: "no shares to sell" });
      return;
    }
    if (userpotfol) {
      let total = quantity * (findstock?.stockprice ?? 0);
      console.log("total is " + total);
      let useraccount = await accounts.findOneAndUpdate(
        { accountid: userid },
        { $inc: { accountbalance: +total } },
        { new: true },
      );
      response.json({
        message: "stock sell",
        findstock,
        useraccount,
        userpotfol,
      });
      return;
    }
  }
});
app.post("/userdetails", async function (request, response) {
  let userid = request.body.userid;
  let userpot = await usersportfolio.find({ userid: userid });
  let useraccount = await accounts.find({ accountid: userid });
  if (!userpot || !useraccount) {
    response.json({ message: "user not found " });
    return;
  }
  response.json({
    userpot,
    useraccount,
  });
});

app.post("/orders/sell", async function (request, response) {
  let userid = request.body.userid;
  let stock = request.body.stockname;
  let quantity = request.body.quantity;
  let side = request.body.side;
  let price = request.body.price;
  let amount = price * quantity;
  let findone = await members.findOne({ _id: userid });
  if (!findone) {
    response.json({ message: "user not found" });
    return;
  }
  if (findone) {
    let findstock = await usersportfolio.findOne({
      userid: userid,
      stockname: stock,
      quantity: { $gte: quantity },
    });
    if (!findstock) {
      response.json({ message: "not enough stock to sell" });
      return;
    }
    if (findstock) {
      let findone = await ordercollection.findOne({
        stockname: stock,
        price: price,
        side: "buy",
        quantity: { $gte: quantity },
        status: "open",
      });
      if (findone) {
        //seller account
        await accounts.findOneAndUpdate(
          { accountid: userid },
          { $inc: { accountbalance: +amount } },
          { new: true },
        );
        await usersportfolio.findOneAndUpdate(
          { userid: userid, stockname: stock },
          { $inc: { quantity: -quantity } },
          { new: true },
        );
        await ordercollection.deleteOne({ userid: userid , price:price , stockname:stock});
        console.log("seller deleted from the oc")

        //buyer account
        await accounts.findOneAndUpdate(
          { accountid: findone.userid },
          { $inc: { accountlock: -amount } },
          { new: true },
        );
        let user= await usersportfolio.findOneAndUpdate(
          { userid: findone.userid, stockname: findone.stockname },
          { $inc: { quantity: +quantity } },
          { new: true },
        );
        if(!user){
         await  usersportfolio.create({userid:findone.userid,stockname:findone.stockname,quantity:quantity})
        }
        await ordercollection.deleteOne({ userid: findone.userid, stockname:findone.stockname, price:findone.price });

        response.json({
          message: "seller an buyer removed from the ordercollection",
        });
        return;
      }
      if (!findone) {
        await ordercollection.create({
          userid: userid,
          quantity: quantity,
          stockname: stock,
          side: side,
          price: price,
          status: "open",
        });
        await usersportfolio.findOneAndUpdate(
          { userid: userid, stockname: stock, quantity: { $gte: quantity } },
          { $inc: { quantity: -quantity, lockshare: +quantity } },
          { new: true },
        );
        response.json({ message: "seller updated to ordercollection " });
        return;
      }
    }
  }
});

app.post("/orders/buy", async function (request, response) {
  let userid = request.body.userid;
  let quantity = request.body.quantity;
  let side = request.body.side;
  let stock = request.body.stockname;
  let price = request.body.price;
  let amount = quantity * price;
  let findones = await members.findOne({ _id: userid });
  if (!findones) {
    response.json({ message: "user not found" });
    return;
  }
  let check = await accounts.findOne({
    accountid: userid,
    accountbalance: { $gte: amount },
  });
  if (check) {
    let findone = await ordercollection.findOne({
      stockname: stock,
      price: price,
      side: "sell",
      quantity: { $gte: quantity },
      status: "open",
    });

    if (findone) {
      //seller account
      await accounts.findOneAndUpdate(
        { accountid: findone.userid },
        { $inc: { accountbalance: +amount} },
        { new: true },
      );
      let check =await usersportfolio.findOneAndUpdate(
        {
          userid: findone.userid,
          stockname: findone.stockname,
          lockshare: { $gte: quantity },
        },
        { $inc: { lockshare: -quantity } },
        { new: true },
      );
      if(!check){response.json({message:"something went wrong"});return;}
      await ordercollection.deleteOne({ userid: findone.userid, quantity:findone.quantity, price:findone.price, stockname:findone.stockname });
      console.log("seller ddel from o.c");

      // buyer account
      let account = await accounts.findOneAndUpdate(
        { accountid: userid, accountbalance: { $gte: amount } },
        { $inc: { accountbalance: -amount } },
        { new: true },
      );

      let users = await usersportfolio.findOneAndUpdate(
        { userid: userid, stockname: stock },
        { $inc: { quantity: +quantity } },
        { new: true },
      );
      if (!users) {
        await usersportfolio.create({
          userid: userid,
          stockname: stock,
          quantity: quantity,
        });
      }

      await ordercollection.deleteOne({ userid: userid,price:price , quantity:quantity, stockname:stock });
      console.log("buyer ddel from o.c");

      response.json({ message: "updation done " });
      return;
    }
    if (!findone) {
      await ordercollection.create({
        userid: userid,
        quantity: quantity,
        stockname: stock,
        side: side,
        price: price,
        status: "open",
      });
      let account = await accounts.findOneAndUpdate(
        { accountid: userid ,accountbalance:{$gte:amount}},
        { $inc: { accountbalance: -amount, accountlock: +amount } },
        { new: true },
      );
      response.json({ message: " buyers ordercollection created", account });
      return;
    }
  }
  response.json({ message: "you accountbalance is not sufficient" });
  return;
});

app.listen(7000, function () {
  console.log("server started");
});
