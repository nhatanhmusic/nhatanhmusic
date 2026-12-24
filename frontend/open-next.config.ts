import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache';
import doQueue from '@opennextjs/cloudflare/overrides/queue/do-queue';

// Web chỉ làm mới theo thời gian (`revalidate`), không dùng revalidateTag /
// revalidatePath, nên không cần tag cache (D1). Thêm hai hàm đó thì phải thêm.
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
});
