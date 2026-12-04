import { ButtonLink, Container } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <h1 className="font-serif text-4xl text-primary">Page not found</h1>
      <p className="mt-3 text-ink/80">The page you are looking for does not exist.</p>
      <ButtonLink href="/" className="mt-6">Back to home</ButtonLink>
    </Container>
  );
}
