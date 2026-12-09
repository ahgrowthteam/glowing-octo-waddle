type ModelError = Error & { status?: number };

/**
 * Tries the models in order, but does not wait for a slow one: after `hedgeMs` the next model
 * starts as well. A model that fails starts the next one at once. The first answer wins and the
 * others are cancelled through their signal. Rejects with the last error if every model fails.
 */
export function raceModels(
    models: readonly string[],
    hedgeMs: number,
    attempt: (model: string, signal: AbortSignal) => Promise<unknown>
): Promise<{ model: string; result: unknown }> {
    return new Promise((resolve, reject) => {
        const controllers: AbortController[] = [];
        let next = 0;
        let running = 0;
        let settled = false;
        let lastError: ModelError | undefined;
        let hedgeTimer: ReturnType<typeof setTimeout> | undefined;

        const launch = (): boolean => {
            clearTimeout(hedgeTimer);
            if (settled || next >= models.length) return false;
            const model = models[next++];
            const controller = new AbortController();
            controllers.push(controller);
            running++;
            attempt(model, controller.signal).then(
                (result) => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(hedgeTimer);
                    controllers.forEach((c) => c !== controller && c.abort());
                    resolve({ model, result });
                },
                (err: ModelError) => {
                    running--;
                    if (settled) return;
                    lastError = err;
                    if (!launch() && running === 0) {
                        settled = true;
                        reject(lastError);
                    }
                }
            );
            hedgeTimer = setTimeout(launch, hedgeMs);
            return true;
        };
        launch();
    });
}
