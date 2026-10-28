import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminGate } from "./AdminGate";

const auth = vi.hoisted(() => ({ resend: vi.fn(), signInWithPassword: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
vi.mock("@/hooks/useAdmin", () => ({ useAdmin: () => ({ session: null, isAdmin: false, loading: false }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Barber confirmation", () => {
  it("resends signup confirmation to the entered account and returns to admin", async () => {
    auth.resend.mockResolvedValue({ error: null });
    render(<AdminGate><div /></AdminGate>);
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: " barber@example.com " } });
    fireEvent.click(screen.getByRole("button", { name: "Reenviar correo de confirmación" }));
    await waitFor(() => expect(auth.resend).toHaveBeenCalledWith({ type: "signup", email: "barber@example.com", options: { emailRedirectTo: `${window.location.origin}/admin` } }));
  });
  it("does not request confirmation without an email", () => {
    render(<AdminGate><div /></AdminGate>);
    fireEvent.click(screen.getByRole("button", { name: "Reenviar correo de confirmación" }));
    expect(auth.resend).not.toHaveBeenCalled();
  });
});