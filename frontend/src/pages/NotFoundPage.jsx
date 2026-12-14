import { Link } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Container from '../components/ui/Container.jsx';

export default function NotFoundPage() {
  return (
    <Container className="flex min-h-[80vh] flex-col items-center justify-center pt-16 text-center">
      <p className="font-mono text-7xl font-bold text-gradient">404</p>
      <h1 className="mt-4 text-2xl font-semibold text-white">Page not found</h1>
      <p className="mt-2 text-slate-400">That page does not exist.</p>
      <Button as={Link} to="/" className="mt-8">
        Go home
      </Button>
    </Container>
  );
}
