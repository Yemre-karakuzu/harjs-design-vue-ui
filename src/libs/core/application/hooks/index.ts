import { inject } from "vue";
import { ConfigContext, createDefaultConfig } from "../contexts/Config";
import { LoadingContext, createDefaultLoading } from "../contexts/Loading";
import useNotification from "./useNotification";
import useConfirm from "./useConfirm";
import usePresence from "./usePresence";
import useTranslation from "./useTranslation";
import useValidation from "./useValidation";

const useLayout = () => inject(ConfigContext, createDefaultConfig, true);
const useLoading = () => inject(LoadingContext, createDefaultLoading, true);

export { useLayout, useLoading, useNotification, useConfirm, usePresence, useTranslation, useValidation };
