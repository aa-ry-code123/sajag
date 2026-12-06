import { config } from './config';
import { createApp } from './app';
import { migrate } from './migrate';

await migrate(false);
createApp().listen(config.port, () => {
  console.log(`Sajag server listening on http://localhost:${config.port}`);
});
