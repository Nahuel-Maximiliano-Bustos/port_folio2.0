import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';

const NAV_LINKS = [
  { key: 'about', href: '#sobre-mi', label: 'Sobre Mí', hoverClass: 'hover:text-neon-blue' },
  { key: 'education', href: '#formacion', label: 'Formación', hoverClass: 'hover:text-neon-purple' },
  { key: 'tech_stack', href: '#tecnologias', label: 'Tecnologías', hoverClass: 'hover:text-neon-green' },
  { key: 'projects', href: '#proyectos', label: 'Proyectos', hoverClass: 'hover:text-neon-blue' },
  { key: 'contact', href: '#contacto', label: 'Contacto', hoverClass: 'hover:text-neon-purple' },
];

export default function Header() {
  const { content } = usePortfolio();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const visibleLinks = NAV_LINKS.filter(link => content[link.key]?.is_active !== false);
  const showContactCta = content.contact?.is_active !== false;

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      isScrolled ? 'glass py-3' : 'bg-transparent py-5'
    }`}>
      <div className="container mx-auto px-6 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-3 group" onClick={() => setIsMobileMenuOpen(false)}>
          <span className="text-2xl font-bold tracking-widest text-glow">NAHUEL.</span>
        </Link>
        
        <nav className="hidden md:flex gap-8">
          {visibleLinks.map(link => (
            <a
              key={link.key}
              href={link.href}
              className={`text-gray-300 ${link.hoverClass} transition-colors text-sm uppercase tracking-widest font-semibold`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {showContactCta && (
          <a
            href="#contacto"
            className="hidden md:block px-6 py-2 rounded-full bg-white/5 border border-white/10 hover:border-neon-blue hover:text-neon-blue transition-all duration-300 text-sm tracking-widest"
          >
            LET&apos;S TALK
          </a>
        )}

        <button
          className="md:hidden text-gray-300"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
        >
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>
      
      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden glass absolute top-full left-0 right-0 p-4 border-t border-white/10 flex flex-col gap-4">
          {visibleLinks.map(link => (
            <a
              key={link.key}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 hover:bg-white/5 rounded text-gray-300"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
