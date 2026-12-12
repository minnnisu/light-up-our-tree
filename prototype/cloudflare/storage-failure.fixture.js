import worker, { TreeRoom as Room } from './worker.js';

// Test entrypoint only. Trigger a SQLite error after the write so rollback is exercised.
export class TreeRoom extends Room {
  applyEdit(edit) {
    const result = super.applyEdit(edit);
    if (edit.kind === 'ball-red') this.sql.exec('INSERT INTO missing_table VALUES (1)');
    return result;
  }
}

export default worker;
