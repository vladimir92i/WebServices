const express = require("express");
const postgres = require("postgres");
const crypto = require('crypto');
const z = require("zod");

const app = express();
const port = 8000;
const sql = postgres({ db: "mydb", user: "user", password: "password",port:"5433" });

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello World!");
});
	
app.listen(port, () => {
  console.log(`Listening on http://localhost:${port}`);
});

// Schemas
const ProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  about: z.string(),
  price: z.number().positive(),
});
const CreateProductSchema = ProductSchema.omit({ id: true });

const UserSchema = z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    password: z.string(),
})
const CreateUserSchema = UserSchema.omit({ id: true });
const PatchUserSchema = UserSchema.partial()

app.post("/products", async (req, res) => {
  const result = await CreateProductSchema.safeParse(req.body);

  // If Zod parsed successfully the request body
  if (result.success) {
    const { name, about, price } = result.data;

    const product = await sql`
    INSERT INTO products (name, about, price)
    VALUES (${name}, ${about}, ${price})
    RETURNING *
    `;

    res.send(product[0]);
  } else {
    res.status(400).send(result);
  }
});
app.get("/products", async (req, res) => {
  const products = await sql`
    SELECT * FROM products
    `;

  res.send(products);
});

app.get("/products/:id", async (req, res) => {
  const product = await sql`
    SELECT * FROM products WHERE id=${req.params.id}
    `;

  if (product.length > 0) {
    res.send(product[0]);
  } else {
    res.status(404).send({ message: "Not found" });
  }
});

app.delete("/products/:id", async (req, res) => {
  const product = await sql`
    DELETE FROM products
    WHERE id=${req.params.id}
    RETURNING *
    `;

  if (product.length > 0) {
    res.send(product[0]);
  } else {
    res.status(404).send({ message: "Not found" });
  }
});
app.get("/users",async(req,res)=>{
    const users = await sql`
    SELECT * FROM users
    `;

  res.send(users);
})
app.post("/user", async(req,res)=>{

    const result = await CreateUserSchema.safeParse(req.body);

  // If Zod parsed successfully the request body
  if (result.success) {
    const { name, email, password } = result.data;

    const hashPassword = crypto.createHash('sha512').update(password).digest('hex');

    const product = await sql`
    INSERT INTO users (name, email, password)
    VALUES (${name}, ${email}, ${hashPassword})
    RETURNING *
    `;

    res.send(product[0]);
  } else {
    res.status(400).send(result);
  }
})
app.patch("/user/:id", async(req,res)=>{
    const result = await PatchUserSchema.safeParse(req.body)

    if (result.success) {
    const { name, email, password } = result.data;

    let Hashpassword
    if (password){
    Hashpassword = crypto.createHash('sha512').update(password).digest('hex')
    }

    const PastUser = await sql`
    SELECT * 
    FROM users
    WHERE id = ${req.params.id}
    `
    const NewName = name ?? PastUser[0].name;
    const NewEmail = email ?? PastUser[0].email;
    const NewPassword = Hashpassword ??  PastUser[0].password;

    const NewUser = await sql`
    UPDATE users 
    SET name = ${NewName}, email = ${NewEmail}, password = ${NewPassword}
    WHERE id = ${req.params.id}
    RETURNING *
    `;

    res.send(NewUser[0]);
  } else {
    res.status(400).send(result);
  }
})
app.put("/user/:id",async(req,res)=>{
     const result = await UserSchema.safeParse(req.body)

    if (result.success) {
    const { name, email, password } = result.data;

    const Hashpassword = crypto.createHash('sha512').update(password).digest('hex')
    
    const User = await sql`
    UPDATE users 
    SET name = ${name}, email = ${email}, password = ${Hashpassword}
    WHERE id = ${req.params.id}
    RETURNING *
    `;

    res.send(User[0]);
  } else {
    res.status(400).send(result);
  }
})