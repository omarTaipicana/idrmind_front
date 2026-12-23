import { useTranslation } from "../preferences/Preferences";
import PaymentCourseCode from "../components/shared/PaymentCourseCode";
import PaymentReviewDialog from "../components/shared/PaymentReviewDialog";
import { LuClipboardList, LuCircleCheck, LuPackage, LuCreditCard, LuTicket, LuRotateCcw, LuBrain, LuGraduationCap, LuHistory, LuFileSearch, LuArchive, LuBriefcase, LuLandmark, LuGlobe, LuSave, LuX, LuPencil, LuEye, LuChartColumn, LuLoaderCircle, LuReceiptText, LuClock, LuFilterX, LuTrash2, LuDownload, LuArrowUp, LuArrowDown, LuCircleX } from "react-icons/lu";
import ModuleSections from "../components/shared/ModuleSections";
import { PaymentHistoryDialog } from "./AuditLogs";
import RefundPanel from "../components/affiliates/RefundPanel";
import CouponApplications from "../components/admin/CouponApplications";
import {CouponSummary} from "../components/CouponBenefit";
import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { io } from "socket.io-client";

import "./styles/ValidacionPago.css";

import useCrud from "../hooks/useCrud";
import { affiliateApi } from "../services/affiliateApi";

import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

import useAuth from "../hooks/useAuth";

import IsLoading from "../components/shared/isLoading";

import { useForm } from "react-hook-form";

import { useDispatch } from "react-redux";

import { showAlert } from "../store/states/alert.slice";

import axios from "axios";

import getConfigToken from "../services/getConfigToken";

const urlBase =
  import.meta.env.VITE_API_URL;

const BASEURL =
  import.meta.env.VITE_API_URL;



const PATH_PAGOS = "/pagos";
const PATH_VARIABLES = "/variables";

function PaymentFlag({ active }) {
  const Icon = active ? LuCircleCheck : LuCircleX;
  return <Icon className={active ? "vpFlag vpFlag--yes" : "vpFlag"} role="img" aria-label={active ? "Sí" : "No"} />;
}

const ValidacionPago = ({ access }) => {
  const t = useTranslation();
  const canReadCoupons = access.pages.principal || access.permissions.includes("coupons.read");
  const canManageBilling = access.pages.principal || access.permissions.includes("billing.manage");
  const canReadRefunds = access.pages.principal || access.permissions.includes("affiliates.read") || access.permissions.includes("payments.refund");
  const canManageRefunds = access.pages.principal || access.permissions.includes("payments.refund");
  /* =========================================================
     NAVEGACIÓN
  ========================================================= */

  const [
    activeSection,
    setActiveSection,
  ] = useState("resumen");


  const contentRef = useRef(null);

  const scrollPosRef =
    useRef(0);

  const lastClickedRef =
    useRef(null);


  /* =========================================================
     REDUX / FORM
  ========================================================= */

  const dispatch =
    useDispatch();

  const {
    register,
    handleSubmit,
    reset,
  } = useForm();

  /* =========================================================
     AUTH
  ========================================================= */

  const [
    ,
    ,
    ,
    loggedUser,
    ,
    ,
    ,
    ,
    ,
    ,
    ,
    ,
    ,
    user,
  ] = useAuth();

  /* =========================================================
     CRUD
  ========================================================= */

  const [
    pagoDashboard,
    getPagoDashboard,
  ] = useCrud();

  const [
    variables,
    getVariables,
  ] = useCrud();

  const [
    pago,
    getPago,
    ,
    ,
    updatePago,
    error,
    isLoading,
  ] = useCrud();

  /* =========================================================
     MODALES
  ========================================================= */

  const [
    showDelete,
    setShowDelete,
  ] = useState(false);

  const [
    pagoIdDelete,
    setPagoIdDelete,
  ] = useState(null);

  const [
    showRestaurar,
    setShowRestaurar,
  ] = useState(false);

  const [
    pagoIdRestaurar,
    setPagoIdRestaurar,
  ] = useState(null);



  /* =========================================================
     FACTURACIÓN
  ========================================================= */

  const [
    isEmitiendoFactura,
    setIsEmitiendoFactura,
  ] = useState(false);

  const [
    facturandoPagoId,
    setFacturandoPagoId,
  ] = useState(null);

  const [
    generaFactura,
    setGeneraFactura,
  ] = useState();

  /* =========================================================
     RESULTADO PSICOMÉTRICO
  ========================================================= */

  const [
    generandoResultadoId,
    setGenerandoResultadoId,
  ] = useState(null);

  /* =========================================================
   MODAL RESULTADO PSICOMÉTRICO
========================================================= */

  const [
    showResultadoModal,
    setShowResultadoModal,
  ] = useState(false);

  const [
    resultadoModalPago,
    setResultadoModalPago,
  ] = useState(null);

  const [
    resultadoModalStatus,
    setResultadoModalStatus,
  ] = useState("confirm");

  /*
   * confirm
   * success
   * error
   * alreadySent
   */

  const [
    resultadoModalMessage,
    setResultadoModalMessage,
  ] = useState("");

  const [
    resultadoModalFecha,
    setResultadoModalFecha,
  ] = useState(null);

  /* =========================================================
     PAGO / EDICIÓN
  ========================================================= */

  const [
    papelera,
    setPapelera,
  ] = useState(false);

  const [
    editPagoId,
    setEditPagoId,
  ] = useState(null);

  const [
    observacion,
    setObservacion,
  ] = useState("");

  const [
    editVerificado,
    setEditVerificado,
  ] = useState(false);

  const [
    verificadoOriginal,
    setVerificadoOriginal,
  ] = useState(false);

  const [
    inputValue,
    setInputValue,
  ] = useState("");

  const [
    editingEntregaId,
    setEditingEntregaId,
  ] = useState(null);

  /* =========================================================
     FILTROS
  ========================================================= */

  const [
    filtroCurso,
    setFiltroCurso,
  ] = useState("");

  const [
    filtroVerificado,
    setFiltroVerificado,
  ] = useState("");

  const [
    filtroMoneda,
    setFiltroMoneda,
  ] = useState("");

  const [
    filtroDistintivo,
    setFiltroDistintivo,
  ] = useState("");

  const [
    filtroGrado,
    setFiltroGrado,
  ] = useState("");

  const [
    filtroEntregado,
    setFiltroEntregado,
  ] = useState("");

  const [
    filtroFechaInicio,
    setFiltroFechaInicio,
  ] = useState("");

  const [
    filtroFechaFin,
    setFiltroFechaFin,
  ] = useState("");

  const [
    filtroCertificado,
    setFiltroCertificado,
  ] = useState("");

  const [
    ordenFechaDesc,
    setOrdenFechaDesc,
  ] = useState(true);

  /* =========================================================
     SCROLL
  ========================================================= */

  const getScroller = () => {
    const el =
      contentRef.current;

    if (!el) {
      return window;
    }

    const st =
      getComputedStyle(el);

    const overflowY =
      st.overflowY;

    const canScroll =
      (
        overflowY === "auto" ||
        overflowY === "scroll"
      ) &&
      el.scrollHeight >
      el.clientHeight + 2;

    return canScroll
      ? el
      : window;
  };

  const saveScroll = () => {
    const scroller =
      getScroller();

    scrollPosRef.current =
      scroller === window
        ? window.scrollY
        : scroller.scrollTop;
  };

  const SCROLL_OFFSET =
    -100;

  const restoreScroll = () => {
    const scroller =
      getScroller();

    const top = Math.max(
      0,
      scrollPosRef.current -
      SCROLL_OFFSET,
    );

    if (
      scroller === window
    ) {
      window.scrollTo(
        0,
        top,
      );
    } else {
      scroller.scrollTop =
        top;
    }
  };

  /* =========================================================
     ALERTA FACTURACIÓN
  ========================================================= */

  useEffect(() => {
    if (generaFactura) {
      const message =
        generaFactura.message ??
        "Error inesperado";

      dispatch(
        showAlert({
          message: `⚠️ ${message}`,
          alertType: 2,
        }),
      );
    }
  }, [
    generaFactura,
    dispatch,
  ]);

  /* =========================================================
     ALERTA CRUD
  ========================================================= */

  useEffect(() => {
    if (error) {
      const message =
        error.response?.data
          ?.message ??
        "Error inesperado";

      dispatch(
        showAlert({
          message: `⚠️ ${message}`,
          alertType: 1,
        }),
      );
    }
  }, [
    error,
    dispatch,
  ]);

  /* =========================================================
     DEBOUNCE BÚSQUEDA
  ========================================================= */

  useEffect(() => {
    const handler =
      setTimeout(
        () =>
          setFiltroGrado(
            inputValue,
          ),
        2000,
      );

    return () =>
      clearTimeout(
        handler,
      );
  }, [inputValue]);

  /* =========================================================
     RESTAURAR SCROLL AL EDITAR
  ========================================================= */

  useLayoutEffect(() => {
    if (
      editPagoId == null
    ) {
      return;
    }

    requestAnimationFrame(
      () => {
        requestAnimationFrame(
          () => {
            restoreScroll();

            if (
              lastClickedRef
                .current?.focus
            ) {
              try {
                lastClickedRef.current.focus(
                  {
                    preventScroll:
                      true,
                  },
                );
              } catch {
                lastClickedRef.current.focus();
              }
            }
          },
        );
      },
    );
  }, [editPagoId]);

  /* =========================================================
     CARGA PAGOS + SOCKET
  ========================================================= */

  const [tipoValidacion, setTipoValidacion] = useState("curso");
  const [historyPayment, setHistoryPayment] = useState(null);
  const [reviewPayment, setReviewPayment] = useState(null);
  const validarTest = activeSection === "validarPagos" && tipoValidacion === "test_psicometrico";
  const inValidation = activeSection === "validarPagos";
  const showsPayments = ["validarPagos", "registrarEntregas", "listaPagos", "listaCupones"].includes(activeSection);
  const paymentParams = new URLSearchParams({
    ...(inValidation && { tipoPago: tipoValidacion }),
    ...(!validarTest && { curso: filtroCurso, moneda: filtroMoneda, distintivo: filtroDistintivo,
      entregado: filtroEntregado, certificado: filtroCertificado }),
    verificado: inValidation && papelera ? "" : filtroVerificado,
    busqueda: filtroGrado, fechaInicio: filtroFechaInicio, fechaFin: filtroFechaFin,
  });
  const paymentPath = `${PATH_PAGOS}?${paymentParams}`;
  const [paymentRefresh, setPaymentRefresh] = useState(0);
  const refreshPayments = () => setPaymentRefresh(current => current + 1);

  useEffect(() => {
    if (!showsPayments) return;
    const controller = new AbortController();
    getPago(paymentPath, { signal: controller.signal });
    return () => controller.abort();
  }, [showsPayments, activeSection, paymentPath, paymentRefresh]);

  useEffect(() => {
    if (!showsPayments && activeSection !== "resumen") return;
    const socket = io(BASEURL, { auth: { token: localStorage.getItem("token") } });
    socket.on("pagoActualizado", refreshPayments);
    socket.on("resultadoPsicometricoGenerado", refreshPayments);
    return () => socket.disconnect();
  }, [showsPayments, activeSection]);

  /* =========================================================
     CLASIFICAR PAGOS
  ========================================================= */

  const pagosActivos = [];
  const pagosEliminados = [];
  const pagosDistintivos = [];

  for (
    const pagoItem
    of Array.isArray(pago)
      ? pago
      : []
  ) {
    if (inValidation && (pagoItem.tipoPago || "curso") !== tipoValidacion) continue;
    if (
      pagoItem.confirmacion
    ) {
      pagosActivos.push(
        pagoItem,
      );
    } else {
      pagosEliminados.push(
        pagoItem,
      );
    }

    if (
      pagoItem.confirmacion &&
      (
        pagoItem.distintivo ||
        pagoItem.moneda
      )
    ) {
      pagosDistintivos.push(
        pagoItem,
      );
    }
  }

  /* =========================================================
     CARGA INICIAL
  ========================================================= */

  useEffect(() => {
    loggedUser();
  }, []);

  useEffect(() => {
    if (activeSection === "validarPagos") getVariables(PATH_VARIABLES);
  }, [activeSection]);

  useEffect(() => {
    if (activeSection === "resumen") getPagoDashboard("/pagos_dashboard");
  }, [activeSection, paymentRefresh]);

  /* =========================================================
     INICIAR EDICIÓN
  ========================================================= */

  const iniciarEdicion = (
    p,
    e,
  ) => {
    lastClickedRef.current =
      e?.currentTarget ||
      null;

    saveScroll();

    setEditPagoId(p.id);

    setVerificadoOriginal(
      !!p.verificado,
    );

    reset({
      valorDepositado:
        p.valorDepositado ||
        "",

      entidad:
        p.entidad || "",

      idDeposito:
        p.idDeposito || "",

      verificado:
        !!p.verificado,

      moneda:
        !!p.moneda,

      distintivo:
        !!p.distintivo,

      observacion:
        p.observacion || "",
    });
  };

  const cancelarEdicion = () => {
    setEditPagoId(null);
    setObservacion("");
    setEditVerificado(
      false,
    );
  };

  /* =========================================================
     GUARDAR EDICIÓN
  ========================================================= */

  const guardarEdicion = async (pagoId, data) => {
    try {
      const entidad = String(
        data.entidad || ""
      ).trim();

      const idDeposito = String(
        data.idDeposito || ""
      ).trim();

      /*
       * Si se intenta VALIDAR el pago,
       * Entidad e Id Pago son obligatorios.
       */
      if (data.verificado) {
        if (!entidad) {
          dispatch(
            showAlert({
              message:
                "⚠️ Debes seleccionar la entidad antes de validar el pago.",
              alertType: 1,
            })
          );

          return;
        }

        if (!idDeposito) {
          dispatch(
            showAlert({
              message:
                "⚠️ Debes ingresar el Id Pago antes de validar el pago.",
              alertType: 1,
            })
          );

          return;
        }
      }

      await affiliateApi(
        PATH_PAGOS + "/" + pagoId,
        "put",
        {
          ...data,

          entidad,
          idDeposito,

          valorDepositado:
            parseFloat(
              data.valorDepositado
            ),

          usuarioEdicion:
            user?.email || "",
        }
      );

      refreshPayments();

      cancelarEdicion();
    } catch (error) {
      console.error(
        "Error al guardar pago:",
        error
      );

      dispatch(
        showAlert({
          message:
            error?.response?.data?.message || "❌ Error al guardar los cambios.",
          alertType: 1,
        })
      );
    }
  };

  /* =========================================================
     ELIMINAR
  ========================================================= */

  const deletePagoPr =
    async (id) => {
      try {
        await updatePago(
          PATH_PAGOS,
          id,
          {
            confirmacion:
              false,
          },
        );

        refreshPayments();

        cancelarEdicion();

        setShowDelete(
          false,
        );
      } catch (error) {
        alert(
          "Error al guardar los cambios.",
        );
      }
    };

  /* =========================================================
     RESTAURAR
  ========================================================= */

  const restaurarPagoPr =
    async (id) => {
      try {
        await updatePago(
          PATH_PAGOS,
          id,
          {
            confirmacion:
              true,
          },
        );

        refreshPayments();

        cancelarEdicion();

        setShowRestaurar(
          false,
        );
      } catch (error) {
        alert(
          "Error al guardar los cambios.",
        );
      }
    };

  /* =========================================================
     LISTA CURSOS
  ========================================================= */

  const getListaCursos = (
    arr,
  ) => {
    const cursosSet =
      new Set();

    arr.forEach((p) => {
      if (p.curso) {
        cursosSet.add(
          p.curso,
        );
      }
    });

    return Array.from(
      cursosSet,
    );
  };

  const listaCursos =
    getListaCursos(
      Array.isArray(pago)
        ? pago
        : [],
    );


  /* =========================================================
     ORDENAR FECHA
  ========================================================= */

  const ordenarPorFecha = (
    array,
  ) => {
    return [...array].sort(
      (a, b) => {
        const dateA =
          new Date(
            a.createdAt,
          );

        const dateB =
          new Date(
            b.createdAt,
          );

        return ordenFechaDesc
          ? dateB - dateA
          : dateA - dateB;
      },
    );
  };

  const pagosOrdenados =
    ordenarPorFecha(
      pagosActivos,
    );

  /* =========================================================
     EXCEL PAGOS
  ========================================================= */

  const descargarExcel =
    () => {
      const datosExcel =
        pagosActivos.map(
          (p) => ({
            Grado:
              p?.inscripcion
                ?.user
                ?.grado || "",

            Nombres:
              p?.inscripcion
                ?.user
                ?.firstName ||
              "",

            Apellidos:
              p?.inscripcion
                ?.user
                ?.lastName ||
              "",

            Cedula:
              p?.inscripcion
                ?.user?.cI ||
              "",

            Curso:
              p.curso || "",

            "Valor Depositado":
              p.valorDepositado ||
              "0.00",

            Comprobante:
              p.pagoUrl || "",

            Verificado:
              p.verificado
                ? "Sí"
                : "No",

            Fecha:
              p.createdAt
                ? new Date(
                  p.createdAt,
                ).toLocaleDateString()
                : "",

            Email:
              p?.inscripcion
                ?.user?.email ||
              "",

            Celular:
              p?.inscripcion
                ?.user
                ?.cellular ||
              "",
          }),
        );

      const ws =
        XLSX.utils.json_to_sheet(
          datosExcel,
        );

      const wb =
        XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        wb,
        ws,
        "Pagos",
      );

      const wbout =
        XLSX.write(wb, {
          bookType: "xlsx",
          type: "array",
        });

      const blob =
        new Blob(
          [wbout],
          {
            type:
              "application/octet-stream",
          },
        );

      saveAs(
        blob,
        "pagos_filtrados.xlsx",
      );
    };

  /* =========================================================
     EXCEL INSCRIPCIONES
  ========================================================= */

  const descargarExcelInscripcion =
    async () => {
      let inscripcion;
      try {
        ({ data: inscripcion } = await axios.get(`${BASEURL}/inscripcion`, getConfigToken()));
        if (!Array.isArray(inscripcion)) throw new Error("Respuesta inválida");
      } catch {
        dispatch(showAlert({ message: "No se pudieron descargar las inscripciones.", alertType: 1 }));
        return;
      }
      const datosExcel = [
        ...inscripcion,
      ]
        .sort(
          (a, b) =>
            new Date(
              a.createdAt,
            ) -
            new Date(
              b.createdAt,
            ),
        )
        .map((i) => ({
          id: i?.id || "",

          grado:
            i?.user?.grado ||
            "",

          nombres:
            i?.user
              ?.firstName ||
            "",

          apellidos:
            i?.user
              ?.lastName ||
            "",

          cedula:
            i?.user?.cI ||
            "",

          email:
            i?.user?.email ||
            "",

          aceptacion:
            i?.aceptacion ||
            "",

          curso:
            i?.curso || "",

          userId:
            i?.userId || "",

          createdAt:
            i?.createdAt ||
            "",

          updatedAt:
            i?.updatedAt ||
            "",

          courseId:
            i?.courseId ||
            "",

          observacion:
            i?.observacion ||
            "",

          usuarioEdicion:
            i?.usuarioEdicion ||
            "",
        }));

      const ws =
        XLSX.utils.json_to_sheet(
          datosExcel,
        );

      const wb =
        XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        wb,
        ws,
        "inscripcion",
      );

      const wbout =
        XLSX.write(wb, {
          bookType: "xlsx",
          type: "array",
        });

      const blob =
        new Blob(
          [wbout],
          {
            type:
              "application/octet-stream",
          },
        );

      saveAs(
        blob,
        "inscripciones.xlsx",
      );
    };

  /* =========================================================
     FACTURACIÓN
  ========================================================= */

  const emitirFacturaManual =
    async (pagoId) => {
      try {
        if (
          !canManageBilling || isEmitiendoFactura
        ) {
          return;
        }

        setIsEmitiendoFactura(
          true,
        );

        setFacturandoPagoId(
          pagoId,
        );

        const { data } =
          await axios.post(
            `${urlBase}/contifico/factura/emitir-manual`,
            {
              pagoId,
            },
            getConfigToken(),
          );

        setGeneraFactura(
          data,
        );

        refreshPayments();
      } catch (e) {
        console.error(
          "Error emitir factura:",
          e.response?.data ||
          e.message,
        );
        const invoiceError = e.response?.data?.error;
        dispatch(showAlert({
          message: typeof invoiceError === "string" ? invoiceError : "No se pudo emitir la factura.",
          alertType: 1,
        }));
      } finally {
        setIsEmitiendoFactura(
          false,
        );

        setFacturandoPagoId(
          null,
        );
      }
    };

  const getFacturaUI = (
    p,
  ) => {
    if (
      !p.contificoDocumentoId
    ) {
      return {
        type: "emitir",
        label:
          "Emitir factura",
      };
    }

    if (
      p.contificoAutorizacion
    ) {
      return {
        type: "ver",

        label:
          "Ver factura",

        href:
          p.contificoUrlRide ||
          p.contificoUrlXml,
      };
    }

    return {
      type: "pendiente",
      label: "Pendiente SRI",
    };
  };

  /* =========================================================
     LIMPIAR FILTROS
  ========================================================= */

  const limpiarFiltrosBase =
    () => {
      setFiltroCurso("");
      setFiltroVerificado("");
      setFiltroMoneda("");
      setFiltroDistintivo("");
      setFiltroGrado("");
      setInputValue("");
      setFiltroEntregado("");
      setFiltroFechaInicio("");
      setFiltroFechaFin("");
      setFiltroCertificado("");
    };

  /* =========================================================
     CERTIFICAR
  ========================================================= */

  const handleCertificar =
    async (id) => {
      if (!id) {
        dispatch(
          showAlert({
            message:
              "❌ No se pudo obtener el ID del pago",

            alertType: 1,
          }),
        );

        return;
      }

      const ok =
        window.confirm(
          "🎓 Estás a punto de generar el certificado oficial de este participante.\n\n" +
          "Una vez emitido, el certificado quedará registrado en el sistema y será enviado al usuario.\n\n" +
          "¿Deseas continuar?",
        );

      if (!ok) {
        return;
      }

      try {
        await axios.post(
          `${urlBase}/pagos/${id}/certificado`,
          {},
          getConfigToken(),
        );

        dispatch(
          showAlert({
            message:
              "✅ Certificado generado y enviado correctamente",

            alertType: 2,
          }),
        );

        refreshPayments();
      } catch (error) {
        console.error(
          "Error certificando:",
          error,
        );

        console.error(
          "Respuesta backend:",
          error?.response?.data,
        );

        dispatch(
          showAlert({
            message:
              error?.response
                ?.data
                ?.message ||
              "❌ Error al generar certificado",

            alertType: 1,
          }),
        );
      }
    };

  /* =========================================================
     GENERAR RESULTADO PSICOMÉTRICO
  ========================================================= */

  /* =========================================================
     SOLICITAR GENERAR RESULTADO PSICOMÉTRICO
  ========================================================= */

  const handleGenerarResultado = (p) => {
    if (!p?.id) {
      setResultadoModalPago(null);

      setResultadoModalStatus(
        "error"
      );

      setResultadoModalMessage(
        "No se pudo obtener el ID del pago."
      );

      setShowResultadoModal(
        true
      );

      return;
    }

    if (
      p.tipoPago !==
      "test_psicometrico" ||
      !p.psychometricEvaluationId
    ) {
      setResultadoModalPago(
        p
      );

      setResultadoModalStatus(
        "error"
      );

      setResultadoModalMessage(
        "Este pago no corresponde a una evaluación psicométrica válida."
      );

      setShowResultadoModal(
        true
      );

      return;
    }

    if (!p.verificado) {
      setResultadoModalPago(
        p
      );

      setResultadoModalStatus(
        "error"
      );

      setResultadoModalMessage(
        "Primero debes validar el pago antes de generar el resultado."
      );

      setShowResultadoModal(
        true
      );

      return;
    }

    /*
     * Abrimos modal profesional
     * de confirmación.
     */
    setResultadoModalPago(
      p
    );

    setResultadoModalStatus(
      "confirm"
    );

    setResultadoModalMessage(
      ""
    );

    setResultadoModalFecha(
      null
    );

    setShowResultadoModal(
      true
    );
  };

  /* =========================================================
   CONFIRMAR GENERACIÓN DE RESULTADO
========================================================= */

  const confirmarGenerarResultado =
    async () => {
      const p =
        resultadoModalPago;

      if (!p?.id) {
        return;
      }

      try {
        setGenerandoResultadoId(
          p.id
        );

        setResultadoModalStatus(
          "processing"
        );

        setResultadoModalMessage(
          "Generando el resultado psicométrico..."
        );

        const { data } =
          await axios.post(
            `${urlBase}/pagos/${p.id}/resultado-psicometrico`,
            {},
            getConfigToken()
          );

        /* ===============================================
           ÉXITO
        =============================================== */

        setResultadoModalStatus(
          "success"
        );

        setResultadoModalMessage(
          data?.message ||
          "El resultado psicométrico fue generado y enviado correctamente."
        );

        /* ===============================================
           REFRESCAR LISTADO
        =============================================== */

        refreshPayments();
      } catch (error) {
        console.error(
          "Error generando resultado psicométrico:",
          error?.response?.data ||
          error
        );

        const backendData =
          error?.response?.data;

        /* ===============================================
           YA ENVIADO
        =============================================== */

        if (
          backendData?.alreadySent
        ) {
          const fecha =
            backendData
              ?.resultadoEmailEnviadoAt
              ? new Date(
                backendData
                  .resultadoEmailEnviadoAt
              ).toLocaleString(
                "es-EC"
              )
              : null;

          setResultadoModalStatus(
            "alreadySent"
          );

          setResultadoModalFecha(
            fecha
          );

          setResultadoModalMessage(
            "El resultado psicométrico ya fue generado y enviado anteriormente."
          );

          return;
        }

        /* ===============================================
           ERROR
        =============================================== */

        setResultadoModalStatus(
          "error"
        );

        setResultadoModalMessage(
          backendData?.message ||
          "No se pudo generar el resultado psicométrico."
        );
      } finally {
        setGenerandoResultadoId(
          null
        );
      }
    };


  /* =========================================================
 CERRAR MODAL RESULTADO
========================================================= */

  const cerrarResultadoModal =
    () => {
      if (
        generandoResultadoId
      ) {
        return;
      }

      setShowResultadoModal(
        false
      );

      setResultadoModalPago(
        null
      );

      setResultadoModalStatus(
        "confirm"
      );

      setResultadoModalMessage(
        ""
      );

      setResultadoModalFecha(
        null
      );
    };

  /* =========================================================
     RENDER
  ========================================================= */

  const verificationSwitch = (
    <div className="idr-table-switch" role="group" aria-label="Filtro rápido de verificación">
      {[["", "Todos"], ["false", "Pendientes"], ["true", "Validados"]].map(([value, label]) => (
        <button key={label} type="button" aria-pressed={filtroVerificado === value}
          onClick={() => setFiltroVerificado(value)}>{t(label)}</button>
      ))}
    </div>
  );

  const renderContent = () => {
    switch (
    activeSection
    ) {
      /* =====================================================
         RESUMEN
      ===================================================== */

      case "resumen":
        return (
          <section className="secCard">
            <div className="secCardHeader">
              <h2 className="secTitle">
                📋 Resumen General
              </h2>
            </div>

            {!pagoDashboard ? (
              <p className="secEmpty">
                Cargando resumen...
              </p>
            ) : (
              <div className="vpResumenGrid"><div className="vpStatCard"><div className="vpStatLabel">Devoluciones realizadas</div><div className="vpStatValue">${Number(pagoDashboard.devoluciones?.devuelto||0).toFixed(2)}</div><small>Reservado pendiente: ${Number(pagoDashboard.devoluciones?.reservado||0).toFixed(2)} · Neto cobrado: ${Number(pagoDashboard.devoluciones?.neto??pagoDashboard.totalPagos??0).toFixed(2)}</small></div>
                <div className="vpStatCard">
                  <div className="vpStatLabel">
                    Total Pagos /
                    Validados
                  </div>

                  <div className="vpStatValue">
                    <span className="vpStatMain">
                      {
                        pagoDashboard.totalPagosNum
                      }
                    </span>

                    <span className="vpStatSep">
                      /
                    </span>

                    <span className="vpStatOk">
                      {
                        pagoDashboard.totalPagosVerificados
                      }
                    </span>
                  </div>
                </div>

                <div className="vpStatCard">
                  <div className="vpStatLabel">
                    Monedas /
                    Entregadas
                  </div>

                  <div className="vpStatValue">
                    <span className="vpStatMain">
                      {pagoDashboard.conteoDistMoneda?.find(
                        (c) =>
                          c.name ===
                          "Moneda",
                      )?.value ||
                        0}
                    </span>

                    <span className="vpStatSep">
                      /
                    </span>

                    <span className="vpStatOk">
                      {pagoDashboard.conteoDistMoneda?.find(
                        (c) =>
                          c.name ===
                          "Moneda",
                      )?.entregado ||
                        0}
                    </span>
                  </div>
                </div>

                <div className="vpStatCard">
                  <div className="vpStatLabel">
                    Distintivos /
                    Entregados
                  </div>

                  <div className="vpStatValue">
                    <span className="vpStatMain">
                      {pagoDashboard.conteoDistMoneda?.find(
                        (c) =>
                          c.name ===
                          "Distintivo",
                      )?.value ||
                        0}
                    </span>

                    <span className="vpStatSep">
                      /
                    </span>

                    <span className="vpStatOk">
                      {pagoDashboard.conteoDistMoneda?.find(
                        (c) =>
                          c.name ===
                          "Distintivo",
                      )?.entregado ||
                        0}
                    </span>
                  </div>
                </div>

                <div className="vpStatCard">
                  <div className="vpStatLabel">
                    Certificados pagados
                  </div>

                  <div className="vpStatValue">
                    <span className="vpStatMain">
                      {
                        pagoDashboard.totalPagosDinstint
                      }
                    </span>
                  </div>
                </div>
              </div>
            )}
          </section>
        );

      /* =====================================================
         VALIDAR PAGOS
      ===================================================== */

      case "validarPagos":
        return (
          <section className="secCard">
            <div className="secCardHeader">
              <h2 className="secTitle">
                ✅ {t("Validar Pagos")}
              </h2>
            </div>

            <div className="vpValidationSwitches">
              <div className="idr-table-switch" role="group" aria-label="Tipo de pago">
                {[["curso", "Certificados", LuGraduationCap], ["test_psicometrico", "Test", LuBrain]].map(([type, label, Icon]) =>
                  <button key={type} type="button" aria-pressed={tipoValidacion === type} onClick={() => {
                    if (tipoValidacion === type) return;
                    cancelarEdicion();
                    setFiltroCurso("");
                    setFiltroMoneda("");
                    setFiltroDistintivo("");
                    setTipoValidacion(type);
                  }}><Icon aria-hidden="true" /> {t(label)}</button>
                )}
              </div>

              {!papelera && verificationSwitch}
            </div>

            <div className="vpValidationFilters" role="group" aria-label="Filtros de pagos">
              <div className="vpValidationFields">
                {!validarTest && <div className="secInputGroup">
                  <label className="vpLbl" htmlFor="vp-filtro-curso">{t("Curso")}</label>

                  <select
                    id="vp-filtro-curso"
                    className="secInput"
                    value={
                      filtroCurso
                    }
                    onChange={(e) =>
                      setFiltroCurso(
                        e.target.value,
                      )
                    }
                  >
                    <option value="">
                      {t("Todos")}
                    </option>

                    {listaCursos.map(
                      (c) => (
                        <option
                          key={c}
                          value={c}
                        >
                          {c}
                        </option>
                      ),
                    )}
                  </select>
                </div>}

                {!validarTest && <div className="secInputGroup">
                  <label className="vpLbl" htmlFor="vp-filtro-moneda">{t("Moneda")}</label>

                  <select
                    id="vp-filtro-moneda"
                    className="secInput"
                    value={
                      filtroMoneda
                    }
                    onChange={(e) =>
                      setFiltroMoneda(
                        e.target.value,
                      )
                    }
                  >
                    <option value="">
                      {t("Todos")}
                    </option>

                    <option value="true">
                      Sí
                    </option>

                    <option value="false">
                      No
                    </option>
                  </select>
                </div>}

                {!validarTest && <div className="secInputGroup">
                  <label className="vpLbl" htmlFor="vp-filtro-distintivo">{t("Distintivo")}</label>

                  <select
                    id="vp-filtro-distintivo"
                    className="secInput"
                    value={
                      filtroDistintivo
                    }
                    onChange={(e) =>
                      setFiltroDistintivo(
                        e.target.value,
                      )
                    }
                  >
                    <option value="">
                      {t("Todos")}
                    </option>

                    <option value="true">
                      Sí
                    </option>

                    <option value="false">
                      No
                    </option>
                  </select>
                </div>}

                <div className="secInputGroup">
                  <label className="vpLbl" htmlFor="vp-filtro-busqueda">{t("Buscar pago")}</label>

                  <input
                    id="vp-filtro-busqueda"
                    className="secInput"
                    type="text"
                    value={
                      inputValue
                    }
                    onChange={(e) =>
                      setInputValue(
                        e.target.value,
                      )
                    }
                    placeholder={t("Nombre, cédula, referencia o ID")}
                  />
                </div>

                <div className="secInputGroup">
                  <label className="vpLbl" htmlFor="vp-filtro-desde">{t("Fecha desde")}</label>

                  <input
                    id="vp-filtro-desde"
                    className="secInput"
                    type="date"
                    value={
                      filtroFechaInicio
                    }
                    onChange={(e) =>
                      setFiltroFechaInicio(
                        e.target.value,
                      )
                    }
                  />
                </div>

                <div className="secInputGroup">
                  <label className="vpLbl" htmlFor="vp-filtro-hasta">{t("Fecha hasta")}</label>

                  <input
                    id="vp-filtro-hasta"
                    className="secInput"
                    type="date"
                    value={
                      filtroFechaFin
                    }
                    onChange={(e) =>
                      setFiltroFechaFin(
                        e.target.value,
                      )
                    }
                  />
                </div>
              </div>

              <div className="vpValidationTools">
                <button type="button" onClick={limpiarFiltrosBase}>
                  <LuFilterX aria-hidden="true" /> {t("Eliminar filtros")}
                </button>

                <button type="button" onClick={() => setPapelera(!papelera)}>
                  {papelera ? <><LuRotateCcw aria-hidden="true" /> {t("Volver a activos")}</>
                    : <><LuTrash2 aria-hidden="true" /> {t("Papelera")}</>}
                </button>
              </div>
            </div>

            {papelera ? (
              <p className="vpInfoDanger">
                Mostrando{" "}
                {
                  pagosEliminados.length
                }{" "}
                registros eliminados
              </p>
            ) : (
              <p className="vpInfo">
                Mostrando{" "}
                {
                  pagosActivos.length
                }{" "}
                resultados /{" "}
                <span className="vpInfoOk">
                  {
                    pagosActivos.filter(
                      (p) =>
                        p.verificado,
                    ).length
                  }{" "}
                  pagos validados
                </span>
              </p>
            )}

            {(papelera
              ? pagosEliminados
              : pagosOrdenados
            )?.length ? (
              <div className="secTableWrap" role="region" aria-label="Listado de pagos" tabIndex={0}>
                <table className={`secTable vpTable idr-polished-table idr-payment-validation${validarTest ? " idr-payment-test" : ""}`}>
                  <thead>
                    <tr>
                      <th className="idr-payment-person">
                        Discente
                      </th>

                      <th
                        className="vpThSortable"
                        onClick={() =>
                          setOrdenFechaDesc(
                            (prev) =>
                              !prev,
                          )
                        }
                        title="Ordenar por fecha"
                      >
                        Fecha{" "}
                        {ordenFechaDesc
                          ? "⬇️"
                          : "⬆️"}
                      </th>

                      <th className="idr-payment-course">
                        {validarTest ? t("Test") : t("Curso")}
                      </th>

                      <th>
                        {t("Valor")}
                      </th>

                      <th className="idr-payment-bank">
                        {t("Entidad")}
                      </th>

                      <th>
                        {t("Id Pago")}
                      </th>

                      <th>
                        {t("Comprobante")}
                      </th>

                      {!validarTest && <>
                      <th>{t("Certificados")}</th>
                      <th>
                        {t("Calificación")}
                      </th>

                      <th>
                        Actividad
                      </th>

                      </>}

                      <th>
                        {t("Estado")}
                      </th>

                      <th>
                        {t("Observación")}
                      </th>

                      <th className="vp-editor-cell">
                        {t("Historial")}
                      </th>

                      <th>
                        {papelera
                          ? "Restaurar"
                          : "Acciones"}
                      </th>


                    </tr>
                  </thead>

                  <tbody>
                    {(papelera
                      ? pagosEliminados
                      : pagosOrdenados
                    ).map((p) => {
                      const isEditing =
                        editPagoId ===
                        p.id;

                      return (
                        <tr
                          key={p.id}
                        >
                          <td className="idr-payment-person">
                            {p
                              ? `${p?.inscripcion?.user?.firstName || ""} ${p
                                ?.inscripcion
                                ?.user
                                ?.lastName ||
                              ""
                              }`
                              : "Sin Inscripción"}
                          </td>

                          <td className="idr-payment-nowrap">
                            {p.createdAt
                              ? new Date(
                                p.createdAt,
                              ).toLocaleDateString()
                              : "-"}
                          </td>

                          <td className="idr-payment-course">
                            <button type="button" className="idr-course-code" onClick={() => setReviewPayment(p)}
                              title={p.inscripcion?.course?.nombre || p.curso}>
                              {p.curso}
                              <span className="idr-course-tooltip">{p.inscripcion?.course?.nombre || p.curso}</span>
                            </button>
                          </td>

                          <td className="idr-payment-nowrap">
                            <CouponSummary coupon={p.coupon}/>{p.refund?.devuelto>0&&<small className="vpInfoDanger">{p.refund.devuelto>=Number(p.valorDepositado)?"Devuelto totalmente":"Devuelto parcialmente"}: ${Number(p.refund.devuelto).toFixed(2)}</small>}
                            {papelera ? (
                              `$${p.valorDepositado || "0.00"}`
                            ) : isEditing ? (
                              <>
                              <input
                                type="number"
                                step="0.01"
                                {...register(
                                  "valorDepositado",
                                )}
                                className="vpMiniInput"
                              />
                              {!p.verificado&&<small style={{display:"block",marginTop:8}}>El IVA incluido se calcula al validar según la configuración de Afiliados.</small>}</>
                            ) : (
                              `$${p.valorDepositado || "0.00"}`
                            )}
                            {p.verificado&&p.iva!=null&&<small style={{display:"block"}}>IVA incluido: ${Number(p.iva).toFixed(2)}{p.subtotal!=null&&<> · Base: ${Number(p.subtotal).toFixed(2)}</>}</small>}
                          </td>

                          <td className="idr-payment-bank">
                            {papelera ? (
                              p.entidad ||
                              "---"
                            ) : isEditing ? (
                              <select
                                {...register(
                                  "entidad",
                                )}
                                className="secInput vpMiniSelect"
                                required
                              >
                                <option value="">
                                  {t("Entidad")}
                                </option>

                                {[
                                  ...new Set(
                                    variables
                                      .map(
                                        (
                                          v,
                                        ) =>
                                          v.entidad,
                                      )
                                      .filter(
                                        Boolean,
                                      ),
                                  ),
                                ].map(
                                  (
                                    entidad,
                                    i,
                                  ) => (
                                    <option
                                      key={
                                        i
                                      }
                                      value={
                                        entidad
                                      }
                                    >
                                      {
                                        entidad
                                      }
                                    </option>
                                  ),
                                )}
                              </select>
                            ) : (
                              p.entidad ||
                              "---"
                            )}
                          </td>

                          <td className="idr-payment-nowrap">
                            {papelera ? (
                              p.idDeposito ||
                              "---"
                            ) : isEditing ? (
                              <input
                                type="text"
                                {...register(
                                  "idDeposito",
                                )}
                                className="vpMiniInput"
                              />
                            ) : (
                              p.idDeposito ||
                              "---"
                            )}
                          </td>

                          <td>
                            <button className="idr-history-trigger idr-payment-icon" type="button" title="Revisar pago y comprobante"
                              aria-label="Revisar pago y comprobante" onClick={() => setReviewPayment(p)}><LuFileSearch aria-hidden="true" /></button>
                          </td>

                          {!validarTest && <>
                          <td>
                            <div className="idr-certificate-markers">
                              {[
                                [LuBriefcase, "Certificado empresarial", p.cert_emp, p.urlCertificadoEmp],
                                [LuLandmark, "Certificado ministerial", p.cert_mdt, p.urlCertificadoMdt],
                                [LuGlobe, "Certificado internacional", p.cert_int, p.urlCertificadoInt],
                              ].filter(([, , active]) => active === true || active === "true")
                                .map(([Icon, label, , url]) => url ? (
                                  <a key={label} href={url} target="_blank" rel="noopener noreferrer"
                                    className="idr-payment-icon" aria-label={label}><Icon aria-hidden="true" /></a>
                                ) : (
                                  <span key={label} className="idr-payment-icon" tabIndex={0}
                                    role="img" aria-label={label}><Icon aria-hidden="true" /></span>
                                ))}
                              {![p.cert_emp, p.cert_mdt, p.cert_int].some(value => value === true || value === "true") && "—"}
                            </div>
                          </td>

                          <td className="vpTdWrap">
                            {p.moodleAvailable === false ? "No disponible" : p.notaFinal}
                          </td>

                          <td className="idr-payment-nowrap" title={`Aula: ${p.tiempoActividadCurso || "—"} · Zoom: ${p.tiempoZoomCurso || "—"}`}>
                            {p.moodleAvailable === false ? "—" : p.tiempoTotalCurso || "—"}
                          </td>

                          </>}

                          <td
                            style={{
                              textAlign:
                                "center",
                            }}
                          >
                            {!papelera && isEditing ? (
                              <input type="checkbox" aria-label={t("Pago verificado")} {...register("verificado")} />
                            ) : (
                              <span className={`idr-table-status${p.verificado ? " idr-table-status--ok" : ""}`}>
                                {p.verificado ? "Validado" : "Pendiente"}
                              </span>
                            )}
                          </td>

                          <td className="vpTdWrap idr-payment-observation">
                            {papelera ? (
                              p.observacion || "—"
                            ) : isEditing ? (
                              <input
                                type="text"
                                {...register(
                                  "observacion",
                                )}
                                className="vpMiniInput"
                              />
                            ) : (
                              p.observacion || "—"
                            )}
                          </td>

                          <td className="vp-editor-cell">
                            {access.pages.auditLogs ? <button className="idr-history-trigger idr-payment-icon" type="button"
                              aria-label="Ver historial" title="Ver historial" onClick={() => setHistoryPayment(p.id)}><LuHistory aria-hidden="true" /></button> : "—"}
                          </td>

                          {papelera ? (
                            <td>
                              <button
                                className="vpActionBtn vpActionBtn--restore idr-payment-icon" aria-label="Restaurar registro"
                                type="button"
                                title="Restaurar registro"
                                onClick={() => {
                                  setShowRestaurar(
                                    true,
                                  );

                                  setPagoIdRestaurar(
                                    p.id,
                                  );
                                }}
                              >
                                <LuRotateCcw aria-hidden="true" />
                              </button>
                            </td>
                          ) : (
                            <>
                              <td className="vpActionsCell">
                                {isEditing ? (
                                  <div className="vpActions">
                                    <button
                                      onClick={handleSubmit(
                                        (
                                          data,
                                        ) =>
                                          guardarEdicion(
                                            p.id,
                                            data,
                                          ),
                                      )}
                                      className="vpActionBtn vpActionBtn--save idr-payment-icon" aria-label="Guardar cambios"
                                      type="button"
                                      title="Guardar cambios"
                                    >
                                      <LuSave aria-hidden="true" />
                                    </button>

                                    <button
                                      onClick={
                                        cancelarEdicion
                                      }
                                      className="vpActionBtn vpActionBtn--cancel idr-payment-icon" aria-label="Cancelar edición"
                                      type="button"
                                      title="Cancelar edición"
                                    >
                                      <LuX aria-hidden="true" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="vpActions">
                                    {/* VALIDAR */}

                                    <button
                                      onClick={(
                                        e,
                                      ) =>
                                        iniciarEdicion(
                                          p,
                                          e,
                                        )
                                      }
                                      className="vpActionBtn vpActionBtn--edit idr-payment-icon" aria-label="Validar pago"
                                      type="button"
                                      title="Registrar o editar validación"
                                    >
                                      <LuPencil aria-hidden="true" />
                                    </button>

                                    {/* RESULTADO PSICOMÉTRICO */}

                                    {p.tipoPago === "test_psicometrico" &&
                                      p.psychometricEvaluationId && (
                                        <>
                                          {p.resultadoPsicometrico
                                            ?.resultadoGenerado ? (
                                            <a
                                              className="vpActionBtn vpActionBtn--view idr-payment-icon" aria-label="Ver resultado psicométrico"
                                              href={`/#/resultado-psicometrico-admin/${p.psychometricEvaluationId}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              title="Ver resultado psicométrico"
                                            >
                                              <LuEye aria-hidden="true" />
                                            </a>
                                          ) : (
                                            <button
                                              className="vpActionBtn vpActionBtn--result idr-payment-icon" aria-label="Generar resultado psicométrico"
                                              type="button"
                                              disabled={
                                                !p.verificado ||
                                                generandoResultadoId === p.id
                                              }
                                              title={
                                                !p.verificado
                                                  ? "Primero debes validar el pago"
                                                  : "Generar y enviar resultado psicométrico"
                                              }
                                              onClick={() =>
                                                handleGenerarResultado(p)
                                              }
                                            >
                                              {generandoResultadoId === p.id ? <LuLoaderCircle aria-hidden="true" /> : <LuChartColumn aria-hidden="true" />}
                                            </button>
                                          )}
                                        </>
                                      )}

                                    {/* CERTIFICADO */}

                                    {!validarTest && p.verificado &&
                                      p.cert_emp ===
                                      "true" &&
                                      !p.certificadoEmp && (
                                        <button
                                          className="vpActionBtn vpActionBtn--certificate idr-payment-icon" aria-label="Generar certificado"
                                          type="button"
                                          title="Generar certificado"
                                          onClick={() =>
                                            handleCertificar(
                                              p.id,
                                            )
                                          }
                                        >
                                          <LuGraduationCap aria-hidden="true" />
                                        </button>
                                      )}

                                    <button type="button" className="vpActionBtn vpActionBtn--delete idr-payment-icon"
                                      aria-label="Archivar pago" onClick={() => {
                                        setPagoIdDelete(p.id);
                                        setShowDelete(true);
                                      }}><LuArchive aria-hidden="true" /></button>

                                    {/* FACTURA */}

                                    {(() => {
                                      const f =
                                        getFacturaUI(
                                          p,
                                        );

                                      if (
                                        f.type ===
                                        "emitir"
                                      ) {
                                        if (!canManageBilling) return null;
                                        return (
                                          <button
                                            className="vpActionBtn vpActionBtn--invoice idr-payment-icon" aria-label="Emitir factura"
                                            type="button"
                                            disabled={
                                              !p.verificado ||
                                              isEmitiendoFactura
                                            }
                                            title={
                                              !p.verificado
                                                ? "Primero verifica el pago"
                                                : "Emitir factura en Contífico"
                                            }
                                            onClick={() =>
                                              emitirFacturaManual(
                                                p.id,
                                              )
                                            }
                                          >
                                            {facturandoPagoId === p.id ? <LuLoaderCircle aria-hidden="true" /> : <LuReceiptText aria-hidden="true" />}
                                          </button>
                                        );
                                      }

                                      if (
                                        f.type ===
                                        "pendiente"
                                      ) {
                                        return (
                                          <span className="vpActionStatus vpActionStatus--pending idr-payment-icon"
                                            tabIndex={0} role="img" aria-label="Documento pendiente de autorización del SRI"><LuClock aria-hidden="true" /></span>
                                        );
                                      }

                                      if (
                                        f.href
                                      ) {
                                        return (
                                          <a
                                            className="vpActionBtn vpActionBtn--view idr-payment-icon" aria-label="Ver factura"
                                            href={
                                              f.href
                                            }
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="Ver factura"
                                          >
                                            <LuReceiptText aria-hidden="true" />
                                          </a>
                                        );
                                      }

                                      return (
                                        <span className="vpActionStatus vpActionStatus--ok idr-payment-icon"
                                            tabIndex={0} role="img" aria-label="Factura autorizada"><LuCircleCheck aria-hidden="true" /></span>
                                      );
                                    })()}
                                  </div>
                                )}
                              </td>


                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="secEmpty">
                No hay pagos para
                mostrar.
              </p>
            )}
          </section>
        );

      /* =====================================================
         ENTREGAS
      ===================================================== */

      case "registrarEntregas":
        return (
          <section className="secCard">
            <div className="secCardHeader">
              <h2 className="secTitle">
                <LuPackage aria-hidden="true" /> Registrar Entregas
              </h2>
            </div>

            <div className="vpValidationSwitches">{verificationSwitch}</div>
            <div className="vpValidationFilters" role="group" aria-label="Filtros de pagos">
              <div className="vpValidationFields">
              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="entregas-filtro-curso">{t("Curso")}</label>

                <select id="entregas-filtro-curso"
                  className="secInput"
                  value={
                    filtroCurso
                  }
                  onChange={(e) =>
                    setFiltroCurso(
                      e.target.value,
                    )
                  }
                >
                  <option value="">
                    {t("Todos")}
                  </option>

                  {listaCursos.map(
                    (c) => (
                      <option
                        key={c}
                        value={c}
                      >
                        {c}
                      </option>
                    ),
                  )}
                </select>
              </div>


              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="entregas-filtro-moneda">{t("Moneda")}</label>

                <select id="entregas-filtro-moneda"
                  className="secInput"
                  value={
                    filtroMoneda
                  }
                  onChange={(e) =>
                    setFiltroMoneda(
                      e.target.value,
                    )
                  }
                >
                  <option value="">
                    {t("Todos")}
                  </option>

                  <option value="true">
                    Sí
                  </option>

                  <option value="false">
                    No
                  </option>
                </select>
              </div>

              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="entregas-filtro-distintivo">{t("Distintivo")}</label>

                <select id="entregas-filtro-distintivo"
                  className="secInput"
                  value={
                    filtroDistintivo
                  }
                  onChange={(e) =>
                    setFiltroDistintivo(
                      e.target.value,
                    )
                  }
                >
                  <option value="">
                    {t("Todos")}
                  </option>

                  <option value="true">
                    Sí
                  </option>

                  <option value="false">
                    No
                  </option>
                </select>
              </div>

              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="entregas-filtro-entregado">Entregado</label>

                <select id="entregas-filtro-entregado"
                  className="secInput"
                  value={
                    filtroEntregado
                  }
                  onChange={(e) =>
                    setFiltroEntregado(
                      e.target.value,
                    )
                  }
                >
                  <option value="">
                    {t("Todos")}
                  </option>

                  <option value="true">
                    Sí
                  </option>

                  <option value="false">
                    No
                  </option>
                </select>
              </div>

              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="entregas-filtro-buscar">Nombres / Apellidos / Cédula</label>

                <input id="entregas-filtro-buscar"
                  className="secInput"
                  type="text"
                  value={
                    inputValue
                  }
                  onChange={(e) =>
                    setInputValue(
                      e.target.value,
                    )
                  }
                  placeholder="Buscar..."
                />
              </div>

              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="entregas-filtro-desde">Fecha inicio</label>

                <input id="entregas-filtro-desde"
                  className="secInput"
                  type="date"
                  value={
                    filtroFechaInicio
                  }
                  onChange={(e) =>
                    setFiltroFechaInicio(
                      e.target.value,
                    )
                  }
                />
              </div>

              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="entregas-filtro-hasta">Fecha fin</label>

                <input id="entregas-filtro-hasta"
                  className="secInput"
                  type="date"
                  value={
                    filtroFechaFin
                  }
                  onChange={(e) =>
                    setFiltroFechaFin(
                      e.target.value,
                    )
                  }
                />
              </div>
              </div>
              <div className="vpValidationTools">
                <button type="button" onClick={limpiarFiltrosBase}>
                  <LuFilterX aria-hidden="true" /> {t("Eliminar filtros")}
                </button>
              </div>
            </div>

            <p className="vpInfo">
              Mostrando{" "}
              {
                pagosDistintivos.length
              }{" "}
              resultados
            </p>

            <div className="secTableWrap" role="region" aria-label="Listado de pagos" tabIndex={0}>
              <table className="secTable vpTable idr-polished-table idr-payment-validation">
                <thead>
                  <tr>
                    <th>
                      Discente
                    </th>

                    <th
                      className="vpThSortable"
                      onClick={() =>
                        setOrdenFechaDesc(
                          (prev) =>
                            !prev,
                        )
                      }
                      title="Ordenar por fecha"
                    >
                      Fecha{" "}
                      {ordenFechaDesc
                        ? <LuArrowDown aria-hidden="true" />
                        : <LuArrowUp aria-hidden="true" />}
                    </th>

                    <th>
                      {t("Curso")}
                    </th>

                    <th>
                      {t("Moneda")}
                    </th>

                    <th>
                      {t("Distintivo")}
                    </th>

                    <th>
                      {t("Valor")}
                    </th>

                    <th>
                      Verificado
                    </th>

                    <th>
                      {t("Comprobante")}
                    </th>

                    <th>
                      Entregado
                    </th>

                    <th>
                      {t("Acción")}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pagosDistintivos.map(
                    (p) => {
                      const startEditing =
                        () => {
                          setEditingEntregaId(
                            p.id,
                          );

                          reset({
                            entregado:
                              p.entregado,
                          });
                        };

                      const guardarEntrega =
                        handleSubmit(
                          async (
                            data,
                          ) => {
                            try {
                              await updatePago(
                                PATH_PAGOS,
                                p.id,
                                {
                                  entregado:
                                    data.entregado,
                                },
                              );

                              refreshPayments();

                              setEditingEntregaId(
                                null,
                              );
                            } catch (error) {
                              alert(
                                "Error al actualizar entrega.",
                              );
                            }
                          },
                        );

                      return (
                        <tr
                          key={p.id}
                        >
                          <td className="idr-payment-person">
                            {p
                              ? `${p?.inscripcion?.user?.grado || ""} ${p?.inscripcion?.user?.firstName || ""} ${p?.inscripcion?.user?.lastName || ""}`
                              : "Sin Inscripción"}
                          </td>

                          <td>
                            {p.createdAt
                              ? new Date(
                                p.createdAt,
                              ).toLocaleDateString()
                              : "-"}
                          </td>

                          <td className="idr-payment-course">
                            <PaymentCourseCode code={p.curso} name={p.inscripcion?.course?.nombre} />
                          </td>

                          <td
                            style={{
                              textAlign:
                                "center",
                            }}
                          >
                            <PaymentFlag active={p.moneda} />
                          </td>

                          <td
                            style={{
                              textAlign:
                                "center",
                            }}
                          >
                            <PaymentFlag active={p.distintivo} />
                          </td>

                          <td>
                            {`$${p.valorDepositado || "0.00"}`}
                          </td>

                          <td
                            style={{
                              textAlign:
                                "center",
                            }}
                          >
                            <PaymentFlag active={p.verificado} />
                          </td>

                          <td>
                            {p.pagoUrl ? (
                              <a
                                className="idr-history-trigger idr-payment-icon" aria-label={t("Ver comprobante")} title={t("Ver comprobante")}
                                href={
                                  p.pagoUrl
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                              ><LuFileSearch aria-hidden="true" /></a>
                            ) : (
                              "No disponible"
                            )}
                          </td>

                          <td
                            style={{
                              textAlign:
                                "center",
                            }}
                          >
                            {editingEntregaId ===
                              p.id ? (
                              <input
                                type="checkbox"
                                aria-label="Entrega registrada"
                                {...register(
                                  "entregado",
                                )}
                              />
                            ) : <PaymentFlag active={p.entregado} />}
                          </td>

                          <td>
                            {editingEntregaId ===
                              p.id ? (
                              <div className="vpActions">
                                <button
                                  onClick={
                                    guardarEntrega
                                  }
                                  className="vpActionBtn vpActionBtn--save idr-payment-icon" aria-label="Guardar entrega" title="Guardar entrega"
                                  type="button"
                                >
                                  <LuSave aria-hidden="true" />
                                </button>

                                <button
                                  onClick={() =>
                                    setEditingEntregaId(
                                      null,
                                    )
                                  }
                                  className="vpActionBtn vpActionBtn--cancel idr-payment-icon" aria-label="Cancelar edición" title="Cancelar edición"
                                  type="button"
                                >
                                  <LuX aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={
                                  startEditing
                                }
                                className="vpActionBtn vpActionBtn--edit idr-payment-icon" aria-label="Editar entrega" title="Editar entrega"
                                type="button"
                              >
                                <LuPencil aria-hidden="true" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    },
                  )}
                </tbody>
              </table>
            </div>
          </section>
        );

      /* =====================================================
         LISTA PAGOS
      ===================================================== */

      case "listaPagos":
        return (
          <section className="secCard">
            <div className="secCardHeader">
              <h2 className="secTitle">
                <LuCreditCard aria-hidden="true" /> {t("Lista de Pagos")}
              </h2>
            </div>

            <div className="vpValidationSwitches">{verificationSwitch}</div>
            <div className="vpValidationFilters" role="group" aria-label="Filtros de pagos">
              <div className="vpValidationFields">

              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="lista-filtro-certificado">{t("Certificado")}</label>

                <select id="lista-filtro-certificado"
                  className="secInput"
                  value={
                    filtroCertificado
                  }
                  onChange={(e) =>
                    setFiltroCertificado(
                      e.target.value,
                    )
                  }
                >
                  <option value="">
                    {t("Todos")}
                  </option>

                  <option value="true">
                    Con Certificado
                  </option>

                  <option value="false">
                    Sin Certificado
                  </option>
                </select>
              </div>

              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="lista-filtro-desde">Fecha inicio</label>

                <input id="lista-filtro-desde"
                  className="secInput"
                  type="date"
                  value={
                    filtroFechaInicio
                  }
                  onChange={(e) =>
                    setFiltroFechaInicio(
                      e.target.value,
                    )
                  }
                />
              </div>

              <div className="secInputGroup">
                <label className="vpLbl" htmlFor="lista-filtro-hasta">Fecha fin</label>

                <input id="lista-filtro-hasta"
                  className="secInput"
                  type="date"
                  value={
                    filtroFechaFin
                  }
                  onChange={(e) =>
                    setFiltroFechaFin(
                      e.target.value,
                    )
                  }
                />
              </div>


              </div>
              <div className="vpValidationTools">
                <button type="button" onClick={limpiarFiltrosBase}>
                  <LuFilterX aria-hidden="true" /> {t("Eliminar filtros")}
                </button>
                {user?.isSuperAdmin === true && (
                  <>
                    <button type="button" onClick={descargarExcel}>
                      <LuDownload aria-hidden="true" /> Descargar pagos
                    </button>
                    <button type="button" onClick={descargarExcelInscripcion}>
                      <LuDownload aria-hidden="true" /> Descargar inscripciones
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="secCount">
              Total:{" "}
              {
                pagosActivos.length
              }
            </div>

            <div className="secTableWrap" role="region" aria-label="Listado de pagos" tabIndex={0}>
              <table className="secTable vpTable idr-polished-table idr-payment-validation">
                <thead>
                  <tr>
                    <th>
                      {t("Nombres")}
                    </th>

                    <th>
                      {t("Apellidos")}
                    </th>

                    <th>
                      {t("Cédula")}
                    </th>

                    <th
                      className="vpThSortable"
                      onClick={() =>
                        setOrdenFechaDesc(
                          (prev) =>
                            !prev,
                        )
                      }
                      title="Ordenar por fecha"
                    >
                      Fecha{" "}
                      {ordenFechaDesc
                        ? <LuArrowDown aria-hidden="true" />
                        : <LuArrowUp aria-hidden="true" />}
                    </th>

                    <th>
                      {t("Curso")}
                    </th>

                    <th>
                      {t("Valor")}
                    </th>

                    <th>
                      {t("Comprobante")}
                    </th>

                    <th>
                      {t("Certificado")}
                    </th>

                    <th>
                      Verificado
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pagosActivos.map(
                    (p) => (
                      <tr
                        key={p.id}
                      >
                        <td className="idr-payment-person">
                          {p
                            ?.inscripcion
                            ?.user
                            ?.firstName ||
                            "-"}
                        </td>

                        <td className="idr-payment-person">
                          {p
                            ?.inscripcion
                            ?.user
                            ?.lastName ||
                            "-"}
                        </td>

                        <td>
                          {p
                            ?.inscripcion
                            ?.user?.cI ||
                            "-"}
                        </td>

                        <td>
                          {p.createdAt
                            ? new Date(
                              p.createdAt,
                            ).toLocaleDateString()
                            : "-"}
                        </td>

                        <td className="idr-payment-course">
                            <PaymentCourseCode code={p.curso} name={p.inscripcion?.course?.nombre} />
                          </td>

                        <td>
                          $
                          {p.valorDepositado ||
                            "0.00"}
                        </td>

                        <td>
                          {p.pagoUrl ? (
                            <a
                              className="idr-history-trigger idr-payment-icon" aria-label={t("Ver comprobante")} title={t("Ver comprobante")}
                              href={
                                p.pagoUrl
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                            ><LuFileSearch aria-hidden="true" /></a>
                          ) : (
                            "No disponible"
                          )}
                        </td>

                        <td>
                          {p?.urlCertificado ? (
                            <a
                              className="idr-history-trigger idr-payment-icon" aria-label={t("Ver certificado")} title={t("Ver certificado")}
                              href={
                                p.urlCertificado
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                            ><LuGraduationCap aria-hidden="true" /></a>
                          ) : (
                            "No disponible"
                          )}
                        </td>

                        <td
                          style={{
                            textAlign:
                              "center",
                          }}
                        >
                          <PaymentFlag active={p.verificado} />
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </section>
        );

      /* =====================================================
         INSCRITOS
      ===================================================== */

      case "devoluciones":
        return canReadRefunds ? <RefundPanel canManage={canManageRefunds} /> : null;

      case "listaCupones":
        return canReadCoupons ? <CouponApplications
          onPayments={() => setActiveSection("validarPagos")}
          canIssueCoupon={access.pages.principal || access.permissions.includes("coupons.issue_certificate")}
          canIssuePayment={access.pages.principal || access.permissions.includes("payments.issue_certificate")}
        /> : null;

      default:
        return null;
    }
  };

  /* =========================================================
     RETURN PRINCIPAL
  ========================================================= */

  return (
    <div className="secPage">
      {reviewPayment && <PaymentReviewDialog payment={reviewPayment} onClose={() => setReviewPayment(null)} />}
      {historyPayment && access.pages.auditLogs && <PaymentHistoryDialog key={historyPayment}
        paymentId={historyPayment} onClose={() => setHistoryPayment(null)} />}
      {isLoading && (
        <IsLoading />
      )}


      <div className="secShell vpShell">

        {/* =================================================
    MODAL RESULTADO PSICOMÉTRICO
================================================= */}

        {showResultadoModal && (
          <div
            className="vpResultModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vp-result-modal-title"
          >
            <div
              className="vpResultModal__backdrop"
              onClick={() => {
                if (
                  resultadoModalStatus !==
                  "processing"
                ) {
                  cerrarResultadoModal();
                }
              }}
            />

            <article
              className={`vpResultModal__card vpResultModal__card--${resultadoModalStatus}`}
            >
              {resultadoModalStatus !==
                "processing" && (
                  <button
                    type="button"
                    className="vpResultModal__close"
                    onClick={
                      cerrarResultadoModal
                    }
                    aria-label={t("Cerrar")}
                  >
                    ×
                  </button>
                )}

              {/* =============================================
          LOGO
      ============================================= */}

              <div className="vpResultModal__brand">
                <img
                  src="/images/test_logo.png"
                  alt="Proyecto Pensar"
                />
              </div>

              {/* =============================================
          CONFIRMAR
      ============================================= */}

              {resultadoModalStatus ===
                "confirm" && (
                  <>
                    <div className="vpResultModal__icon vpResultModal__icon--confirm">
                      📊
                    </div>

                    <span className="vpResultModal__eyebrow">
                      PROYECTO PENSAR
                    </span>

                    <h2 id="vp-result-modal-title">
                      Generar resultado psicométrico
                    </h2>

                    <p className="vpResultModal__lead">
                      Estás a punto de liberar
                      el resultado de esta
                      evaluación y enviarlo al
                      participante.
                    </p>

                    <div className="vpResultModal__participant">
                      <div className="vpResultModal__avatar">
                        {resultadoModalPago
                          ?.inscripcion
                          ?.user
                          ?.firstName?.charAt(
                            0
                          )
                          ?.toUpperCase() ||
                          "P"}
                      </div>

                      <div>
                        <span>
                          Participante
                        </span>

                        <strong>
                          {[
                            resultadoModalPago
                              ?.inscripcion
                              ?.user
                              ?.firstName,

                            resultadoModalPago
                              ?.inscripcion
                              ?.user
                              ?.lastName,
                          ]
                            .filter(Boolean)
                            .join(" ") ||
                            "Participante"}
                        </strong>

                        {resultadoModalPago
                          ?.inscripcion
                          ?.user
                          ?.email && (
                            <small>
                              {
                                resultadoModalPago
                                  .inscripcion
                                  .user.email
                              }
                            </small>
                          )}
                      </div>
                    </div>

                    <div className="vpResultModal__summary">
                      <div>
                        <span>
                          {t("Test")}
                        </span>

                        <strong>
                          {resultadoModalPago
                            ?.curso ||
                            "-"}
                        </strong>
                      </div>

                      <div>
                        <span>
                          Pago
                        </span>

                        <strong>
                          Validado
                        </strong>
                      </div>

                      <div>
                        <span>
                          Evaluación
                        </span>

                        <strong>
                          Disponible
                        </strong>
                      </div>
                    </div>

                    <div className="vpResultModal__notice">
                      <span>
                        ✉️
                      </span>

                      <div>
                        <strong>
                          Se enviará por correo
                        </strong>

                        <p>
                          El participante recibirá
                          un enlace personal para
                          consultar su informe de
                          resultados.
                        </p>
                      </div>
                    </div>

                    <div className="vpResultModal__actions">
                      <button
                        type="button"
                        className="vpResultModal__btn vpResultModal__btn--secondary"
                        onClick={
                          cerrarResultadoModal
                        }
                      >
                        {t("Cancelar")}
                      </button>

                      <button
                        type="button"
                        className="vpResultModal__btn vpResultModal__btn--primary"
                        onClick={
                          confirmarGenerarResultado
                        }
                      >
                        Generar y enviar
                      </button>
                    </div>
                  </>
                )}

              {/* =============================================
          PROCESANDO
      ============================================= */}

              {resultadoModalStatus ===
                "processing" && (
                  <>
                    <div className="vpResultModal__loader">
                      <span />
                    </div>

                    <span className="vpResultModal__eyebrow">
                      PROCESANDO
                    </span>

                    <h2>
                      Generando resultado
                    </h2>

                    <p className="vpResultModal__lead">
                      Estamos preparando el
                      informe psicométrico y el
                      enlace personal del
                      participante.
                    </p>

                    <div className="vpResultModal__processingSteps">
                      <div>
                        <span>
                          ✓
                        </span>

                        <p>
                          Validando evaluación
                        </p>
                      </div>

                      <div>
                        <span>
                          ✓
                        </span>

                        <p>
                          Preparando resultados
                        </p>
                      </div>

                      <div>
                        <span className="vpResultModal__processingDot">
                          •
                        </span>

                        <p>
                          Generando acceso al
                          informe
                        </p>
                      </div>
                    </div>
                  </>
                )}

              {/* =============================================
          ÉXITO
      ============================================= */}

              {resultadoModalStatus ===
                "success" && (
                  <>
                    <div className="vpResultModal__successAnimation">
                      <span className="vpResultModal__successRing" />

                      <span className="vpResultModal__successCheck">
                        ✓
                      </span>
                    </div>

                    <span className="vpResultModal__eyebrow">
                      RESULTADO GENERADO
                    </span>

                    <h2>
                      Informe disponible
                    </h2>

                    <p className="vpResultModal__lead">
                      {resultadoModalMessage}
                    </p>

                    <div className="vpResultModal__successPanel">
                      <div>
                        ✉️
                      </div>

                      <section>
                        <strong>
                          Correo enviado
                        </strong>

                        <p>
                          El participante ya puede
                          acceder a su informe
                          mediante el enlace
                          personal enviado a su
                          correo electrónico.
                        </p>

                        {resultadoModalPago
                          ?.inscripcion
                          ?.user
                          ?.email && (
                            <span>
                              {
                                resultadoModalPago
                                  .inscripcion
                                  .user.email
                              }
                            </span>
                          )}
                      </section>
                    </div>

                    <div className="vpResultModal__actions vpResultModal__actions--single">
                      <button
                        type="button"
                        className="vpResultModal__btn vpResultModal__btn--primary"
                        onClick={
                          cerrarResultadoModal
                        }
                      >
                        Entendido
                      </button>
                    </div>
                  </>
                )}

              {/* =============================================
          YA ENVIADO
      ============================================= */}

              {resultadoModalStatus ===
                "alreadySent" && (
                  <>
                    <div className="vpResultModal__icon vpResultModal__icon--warning">
                      !
                    </div>

                    <span className="vpResultModal__eyebrow">
                      RESULTADO EXISTENTE
                    </span>

                    <h2>
                      Resultado ya enviado
                    </h2>

                    <p className="vpResultModal__lead">
                      {resultadoModalMessage}
                    </p>

                    {resultadoModalFecha && (
                      <div className="vpResultModal__date">
                        <span>
                          Último envío
                        </span>

                        <strong>
                          {
                            resultadoModalFecha
                          }
                        </strong>
                      </div>
                    )}

                    <div className="vpResultModal__actions vpResultModal__actions--single">
                      <button
                        type="button"
                        className="vpResultModal__btn vpResultModal__btn--primary"
                        onClick={
                          cerrarResultadoModal
                        }
                      >
                        Entendido
                      </button>
                    </div>
                  </>
                )}

              {/* =============================================
          ERROR
      ============================================= */}

              {resultadoModalStatus ===
                "error" && (
                  <>
                    <div className="vpResultModal__icon vpResultModal__icon--error">
                      !
                    </div>

                    <span className="vpResultModal__eyebrow vpResultModal__eyebrow--error">
                      NO FUE POSIBLE COMPLETAR EL PROCESO
                    </span>

                    <h2>
                      Error al generar resultado
                    </h2>

                    <p className="vpResultModal__lead">
                      {resultadoModalMessage}
                    </p>

                    <div className="vpResultModal__actions vpResultModal__actions--single">
                      <button
                        type="button"
                        className="vpResultModal__btn vpResultModal__btn--primary"
                        onClick={
                          cerrarResultadoModal
                        }
                      >
                        {t("Cerrar")}
                      </button>
                    </div>
                  </>
                )}
            </article>
          </div>
        )}

        <div
          ref={contentRef}
          className="secContent vpContent"
        >
          <ModuleSections label="Secciones de Validación" sections={[["resumen", "Resumen", LuClipboardList], ["validarPagos", "Validar pagos", LuCircleCheck], ["registrarEntregas", "Entregas", LuPackage], ["listaPagos", "Lista de pagos", LuCreditCard], ...(canReadCoupons ? [["listaCupones", "Cupones", LuTicket]] : []), ...(canReadRefunds ? [["devoluciones", "Devoluciones", LuRotateCcw]] : [])]} selected={activeSection} onSelect={setActiveSection} />
          {renderContent()}
        </div>

        {/* =================================================
            MODAL ELIMINAR
        ================================================= */}

        {showDelete && (
          <div className="modal_overlay">
            <article className="user_delete_content">
              <span>
                ¿Deseas eliminar
                el registro?
              </span>

              <section className="btn_content">
                <button
                  className="btn yes"
                  onClick={() =>
                    deletePagoPr(
                      pagoIdDelete,
                    )
                  }
                  type="button"
                >
                  Sí
                </button>

                <button
                  className="btn no"
                  onClick={() => {
                    setShowDelete(
                      false,
                    );

                    setPagoIdDelete(
                      null,
                    );
                  }}
                  type="button"
                >
                  No
                </button>
              </section>
            </article>
          </div>
        )}

        {/* =================================================
            MODAL RESTAURAR
        ================================================= */}

        {showRestaurar && (
          <div className="modal_overlay">
            <article className="user_delete_content">
              <span>
                ¿Deseas restaurar
                registro?
              </span>

              <section className="btn_content">
                <button
                  className="btn yes"
                  onClick={() =>
                    restaurarPagoPr(
                      pagoIdRestaurar,
                    )
                  }
                  type="button"
                >
                  Sí
                </button>

                <button
                  className="btn no"
                  onClick={() => {
                    setShowRestaurar(
                      false,
                    );

                    setPagoIdRestaurar(
                      null,
                    );
                  }}
                  type="button"
                >
                  No
                </button>
              </section>
            </article>
          </div>
        )}
      </div>
    </div>
  );
};

export default ValidacionPago;