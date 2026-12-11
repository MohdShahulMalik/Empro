import Navbar from './Navbar';
import { Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div className="w-full text-foreground">
      <Navbar/>
      <main>
        <Outlet/>
      </main>
    </div>
  )
}
