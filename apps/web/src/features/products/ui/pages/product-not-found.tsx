import { Link } from "@tanstack/react-router";
import { MessagePage } from "#/shared/ui/message-page";
import { primaryButton } from "#/shared/ui/primary-button";

export function ProductNotFound() {
  return (
    <MessagePage title="We can't find this product" text="It may not be available anymore.">
      <Link to="/" className={primaryButton}>
        See all gear
      </Link>
    </MessagePage>
  );
}
