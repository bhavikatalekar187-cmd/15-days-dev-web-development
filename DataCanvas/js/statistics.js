'use strict';

function numeric(value) {
  return /^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/i.test(value) &&
    Number.isFinite(Number(value));
}

// Profile each column once so the dashboard can explain data quality and ranges.
function statistics({ headers, rows }) {
  let missing = 0;
  const numbers = [];
  const profile = headers.map((name, index) => {
    let empty = 0;
    let numericCount = 0;
    let mean = 0;
    let min = Infinity;
    let max = -Infinity;
    const unique = new Set();

    for (const row of rows) {
      const cell = row[index];
      if (!cell) {
        empty++;
        continue;
      }
      unique.add(cell);
      if (!numeric(cell)) continue;

      const value = Number(cell);
      numericCount++;
      mean = mean * ((numericCount - 1) / numericCount) + value / numericCount;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }

    missing += empty;
    const populated = rows.length - empty;
    const isNumeric = populated > 0 && numericCount === populated;
    if (isNumeric) numbers.push(index);

    return {
      index,
      name,
      type: isNumeric ? 'numeric' : 'categorical',
      missing: empty,
      unique: unique.size,
      numericCount,
      min: numericCount ? min : null,
      max: numericCount ? max : null,
      mean: numericCount ? mean : null
    };
  });

  return {
    records: rows.length,
    columns: headers.length,
    numbers,
    missing,
    profile
  };
}
