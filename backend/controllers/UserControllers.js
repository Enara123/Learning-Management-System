const UserModel = require("../models/UserModel");
const bcrypt = require("bcrypt");
module.exports.getUsers = async (req, res) => {
  try {
    const users = await UserModel.find().select("-password");
    res.send(users);
  } catch (err) {
    console.error(err);
    res.status(500).send({ error: err, msg: "Something went wrong!" });
  }
};

module.exports.saveUser = async (req, res) => {
  try {
    let { name, telephone, username, password } = req.body;
    password = await bcrypt.hash(password, 10);

    const data = await UserModel.create({
      name,
      telephone,
      username,
      password,
    });

    console.log("Saved Successfully...");
    res.status(201).send(data);
  } catch (err) {
    console.error(err);
    res.status(500).send({ error: err, msg: "Something went wrong!" });
  }
};

module.exports.loginUser = async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await UserModel.findOne({ username });

    if (!user) {
      return res.status(400).send("User not found");
    }

    if (!user.password) {
      return res.status(500).send("User password not set");
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (isPasswordValid) {
      res.status(200).send("Success");
      console.log("Logged in Successfully...");
    } else {
      res.status(401).send("Invalid password");
    }
  } catch (err) {
    console.error(err);
    res.status(500).send({ error: err, msg: "Something went wrong!" });
  }
};

module.exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, telephone, username, password } = req.body;

    const updateFields = { name, telephone, username };
    if (password) {
      updateFields.password = await bcrypt.hash(password, 10);
    }

    const updated = await UserModel.findByIdAndUpdate(id, updateFields, {
      new: true,
    }).select("-password");

    if (!updated) {
      return res.status(404).send("User not found");
    }

    res.send("Updated successfully");
  } catch (err) {
    console.error(err);
    res.status(500).send({ error: err, msg: "Something went wrong!" });
  }
};

module.exports.deleteUser = (req, res) => {
  const { id } = req.params;

  UserModel.findByIdAndDelete(id)
    .then(() => res.send("Deleted successfully"))
    .catch((err) => {
      console.log(err);
      res.send({ error: err, msg: "Something went wrong!" });
    });
}; 
