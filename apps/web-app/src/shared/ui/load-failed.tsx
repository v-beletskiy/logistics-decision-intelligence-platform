import { CircleAlert } from "lucide-react";

import { Button } from "./button/button";
import { Card } from "./card";
import { StateMessage } from "./state-message/state-message";

interface LoadFailedProps {
  readonly title: string;
  readonly error: Error;
  readonly isRetrying: boolean;
  readonly onRetry: () => void;
}

export function LoadFailed({
  title,
  error,
  isRetrying,
  onRetry,
}: LoadFailedProps) {
  return (
    <Card role="alert">
      <StateMessage
        icon={<CircleAlert className="size-5" />}
        title={title}
        description={error.message}
        action={
          <Button variant="secondary" disabled={isRetrying} onClick={onRetry}>
            Try again
          </Button>
        }
      />
    </Card>
  );
}
