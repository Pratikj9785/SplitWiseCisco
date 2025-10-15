const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const groupsRouter = require('./routes/groups');
const expensesRouter = require('./routes/expenses');
const balancesRouter = require('./routes/balances');
const { loadSampleData } = require('./dataStore');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Dev helper to load sample data quickly
app.post('/api/dev/load-sample', (req, res) => {
  const data = loadSampleData();
  res.status(200).json(data);
});

// API routers
app.use('/api/groups', groupsRouter);
app.use('/api/groups', expensesRouter); // expenses router uses /:groupId/expenses
app.use('/api/groups', balancesRouter); // balances & settlements routes

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Expense Splitter backend listening on port ${PORT}`);
});
