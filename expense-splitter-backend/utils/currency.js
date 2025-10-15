function round2(n) {
    // returns number rounded to 2 decimal places (for display)
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }
  module.exports = { round2 };
  