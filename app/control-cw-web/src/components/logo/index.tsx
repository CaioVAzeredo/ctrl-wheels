import logo from '../../assets/logo.png'

function Logo({ className }: { className: string }) {
  return <img className={`block object-contain ${className}`} src={logo} width="1024" height="1024" alt="CTRL Wheels" />
}

export default Logo
