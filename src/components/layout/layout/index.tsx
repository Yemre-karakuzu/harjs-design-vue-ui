import LayoutBase from "./LayoutBase";
import Header from "./Header";
import Sider from "./Sider";
import Content from "./Content";
import Section from "./Section";
import Footer from "./Footer";
import { useLayoutSider } from "./context";

const Layout = Object.assign(LayoutBase, { Header, Sider, Content, Section, Footer });

export { useLayoutSider };
export default Layout;
