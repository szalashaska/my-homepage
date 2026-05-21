export function debounce<T extends (...args: Parameters<T>) => void>(
  callback: T,
  delay = 500
) {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      callback(...args);
    }, delay);
  };
}

export function throttle<T extends (...args: Parameters<T>) => void>(
  callback: T,
  delay = 500
) {
  let shouldWait = false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let waitingArgs: any[] | null = null;

  const timeoutFunction = () => {
    if (waitingArgs == null) {
      shouldWait = false;
    } else {
      callback(...(waitingArgs as Parameters<T>));
      waitingArgs = null;
      setTimeout(timeoutFunction, delay);
    }
  };

  return (...args: Parameters<T>) => {
    if (shouldWait) {
      waitingArgs = args;
      return;
    }
    callback(...args);
    shouldWait = true;
    setTimeout(timeoutFunction, delay);
  };
}
