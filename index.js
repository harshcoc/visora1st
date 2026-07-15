const urls = Array.from({ length: 20 }, (_, index) => `/api/user/${index + 1}`);

function fakeRequest(url) {
    return new Promise((resolve, reject) => {
        const delay = Math.floor(Math.random() * 401) + 100;

        setTimeout(() => {
            const shouldFail = Math.random() < 0.2;

            if (shouldFail) {
                reject(new Error('api failure'));
                return;
            }

            resolve({
                id: url.split('/').pop(),
                message: `data get from ${url}`,
            });
        }, delay);
    });
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function executeRequest(url, retries = 2) {
    let attempts = 0;

    while (attempts < retries) {
        attempts++;

        try {
            const data = await fakeRequest(url);
            return {
                url,
                status: 'success',
                data,
                attempts,
            };
        } catch (error) {
            if (attempts >= retries) {
                return {
                    url,
                    status: 'failed',
                    error: error.message,
                    attempts,
                };
            }

            const backoff = 500 * Math.pow(2, attempts - 1);
            console.log(`Retrying ${url} in ${backoff}ms...`);
            await sleep(backoff);
        }
    }
}

async function rateLimitedFetch(urls, concurrency = 5, retries = 2) {
    const results = new Array(urls.length);
    let nextIndex = 0;

    async function worker(workerId) {
        while (true) {
            const currentIndex = nextIndex++;

            if (currentIndex >= urls.length) {
                return;
            }

            const url = urls[currentIndex];
            console.log(`[Worker ${workerId}] processing ${url}...`);

            const result = await executeRequest(url, retries);
            results[currentIndex] = result;

            console.log(
                `[Worker ${workerId}] finished ${url} -> ${result.status} (attempts: ${result.attempts})`
            );
        }
    }

    const workers = [];
    for (let i = 0; i < concurrency; i++) {
        workers.push(worker(i + 1));
    }

    await Promise.all(workers);
    return results;
}

(async () => {
    const results = await rateLimitedFetch(urls, 5, 2);
    console.log('All requests completed:');
    console.log(results);
})();
