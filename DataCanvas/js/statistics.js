'use strict';

function numeric(value) {
  return /^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?$/i.test(value) &&
    Number.isFinite(Number(value));
}

// Return reusable column-quality and numeric-range metadata without changing
// the established statistics() result shape used by the dashboard.
function profileColumns({ headers, rows }) {
  return headers.map((name, index) => {
    let missing = 0;
    let numericCount = 0;
    let mean = 0;
    let min = Infinity;
    let max = -Infinity;
    const unique = new Set();

    for (const row of rows) {
      const cell = row[index];
      if (!cell) {
        missing++;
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

    const populated = rows.length - missing;
    const isNumeric = populated > 0 && numericCount === populated;
    return {
      index,
      name,
      type: isNumeric ? 'numeric' : 'categorical',
      missing,
      unique: unique.size,
      numericCount,
      min: numericCount ? min : null,
      max: numericCount ? max : null,
      mean: numericCount ? mean : null
    };
  });
}

function statistics(data) {
  const profile = profileColumns(data);
  const numbers = [];
  let missing = 0;
  profile.forEach(column => {
    missing += column.missing;
    if (column.type === 'numeric') numbers.push(column.index);
  });
  return {
    records: data.rows.length,
    columns: data.headers.length,
    numbers,
    missing
  };
}
