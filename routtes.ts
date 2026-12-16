import express from "express";
let app= express()
app.use(express.json());

app.post("/signin",(request,response)=>{

})
app.post("/signup",(request,response)=>{
    
})

app.post("/buystock",(request,response)=>{

    let username  = request.body.username;
    let password  = request.body.password;
    let cash      = request.body.cash
    let lockedcash= request.body.lockedcash;
    

})

function check(){

}









app.listen(7000, function(){
    console.log("server started")
})