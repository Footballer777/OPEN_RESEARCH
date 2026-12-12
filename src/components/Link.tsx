type Props = {
  to: string;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
};

export function navigate(to: string) {
  window.history.pushState({}, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function Link({ to, className, children, onClick }: Props) {
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        onClick?.();
        navigate(to);
        window.scrollTo({ top: 0 });
      }}
    >
      {children}
    </a>
  );
}

export function installRouter() {
  window.addEventListener('popstate', () => {
    window.scrollTo({ top: 0 });
  });
}
