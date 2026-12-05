import { Terminal } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

export default function Footer() {
  const { content } = usePortfolio();
  
  const footerData = {
    text: "Diseñado y desarrollado con pasión por Nahuel Maximiliano Bustos.",
    copyright: "© 2026 Todos los derechos reservados.",
    ...(content.footer?.data && typeof content.footer.data === 'object' ? content.footer.data : {})
  };

  const heroData = {
    github_url: "https://github.com/Nahuel-Maximiliano-Bustos",
    linkedin_url: "https://www.linkedin.com/in/nahuel-maximiliano-bustos-b5b977288",
    email: "programandoconnahu@gmail.com",
    ...(content.hero?.data && typeof content.hero.data === 'object' ? content.hero.data : {})
  };

  return (
    <footer className="border-t border-white/10 bg-black py-12 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-1 bg-gradient-to-r from-transparent via-neon-blue to-transparent opacity-50"></div>
      
      <div className="container mx-auto px-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-6">
          <Terminal className="text-neon-blue" size={20} />
          <span className="text-xl font-bold tracking-widest text-glow">NAHUEL.</span>
        </div>
        
        <p className="text-gray-500 text-sm mb-2">
          {footerData.text}
        </p>
        <p className="text-gray-600 text-xs mb-6">
          {footerData.copyright}
        </p>
        
        <nav aria-label="Navegación del pie de página" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs uppercase tracking-widest text-gray-500 mb-6">
          {content.about?.is_active !== false && <a href="#sobre-mi" className="hover:text-neon-blue transition-colors">Sobre Mí</a>}
          {content.education?.is_active !== false && <a href="#formacion" className="hover:text-neon-purple transition-colors">Formación</a>}
          {content.tech_stack?.is_active !== false && <a href="#tecnologias" className="hover:text-neon-green transition-colors">Tecnologías</a>}
          {content.projects?.is_active !== false && <a href="#proyectos" className="hover:text-neon-blue transition-colors">Proyectos</a>}
          {content.contact?.is_active !== false && <a href="#contacto" className="hover:text-neon-purple transition-colors">Contacto</a>}
        </nav>

        <div className="flex justify-center gap-6 text-sm font-semibold">
          <a href={heroData.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-neon-blue transition-colors">LinkedIn</a>
          <a href={heroData.github_url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">GitHub</a>
          <a href={`mailto:${heroData.email}`} className="text-gray-400 hover:text-neon-purple transition-colors">Email</a>
        </div>
      </div>
    </footer>
  );
}
