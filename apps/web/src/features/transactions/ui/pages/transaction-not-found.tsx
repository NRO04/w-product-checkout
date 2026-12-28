import { Link } from "@tanstack/react-router";
import { MessagePage } from "#/shared/ui/message-page";
import { primaryButton } from "#/shared/ui/primary-button";

export function TransactionNotFound() {
  return (
    <MessagePage title="We can't find this order" text="Check that the address is complete.">
      <Link to="/" className={primaryButton}>
        See all gear
      </Link>
    </MessagePage>
  );
}
