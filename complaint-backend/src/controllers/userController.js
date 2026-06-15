const asyncHandler = require("../utils/asyncHandler");
const userService = require("../services/userService");

const register = asyncHandler(async (req, res) => {
  const { full_name, email, password, phone } = req.body;

  const data = await userService.register(full_name, email, password, phone);

  res
    .status(201)
    .json({ success: true, message: "Registration successful", data });
});

const login = asyncHandler(async (req, res) => {
  const data = await userService.login(req.body.email, req.body.password);

  res.json({ success: true, message: "Login successful", data });
});

module.exports = { register, login };
