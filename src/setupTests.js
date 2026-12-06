// react-router 7 uses TextEncoder, which the jsdom in react-scripts' Jest lacks.
import { TextDecoder, TextEncoder } from "util";

Object.assign(global, { TextDecoder, TextEncoder });
