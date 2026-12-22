import express from 'express';

export const app = express();

app.get('/', (_req, res) => {
  res.json({ message: 'Hello from HelpDesk Lite' });
});
