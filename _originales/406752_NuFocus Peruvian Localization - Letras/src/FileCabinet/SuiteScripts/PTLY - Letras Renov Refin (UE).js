/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define([`N/ui/serverWidget`, 'N/runtime', `N/format`],

    function (serverWidget, runtime, format) {

        /**
         * Function definition to be triggered before record is loaded.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type
         * @param {Form} scriptContext.form - Current form
         * @Since 2015.2
         */
        function beforeLoad(scriptContext) {

            const proceso = `PTLY - Letras Renov Refin - beforeLoad`;
            try {
                if (scriptContext.type == `create` || scriptContext.type == `edit`) {
                    log.audit(proceso, `INICIO - scriptContext: `);

                    let form = scriptContext.form;

                    form.clientScriptModulePath = `./PTLY - Letras Renov Refin (CL).js`;

                    form.addButton({
                        id: `custpage_call_search`,
                        label: `Buscar Letras`,
                        functionName: `buscar()`
                    });

                    form.addButton({
                        id: `custpage_call_cal`,
                        label: `Calcular`,
                        functionName: `calcular()`
                    });

                    let custpage_idProcesoRenovacion = form.addField({
                        id: 'custpage_idprocrenovacion',
                        label: 'ID Proceso Renovacion',
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    let custpage_idProcesoRefinanciacion = form.addField({
                        id: `custpage_idprocrefinanciacion`,
                        label: `ID Proceso Refinanciacion`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    let custpage_idTipoPorcentaje = form.addField({
                        id: `custpage_idtipoporcentaje`,
                        label: `ID Tipo Porcentaje`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    let custpage_idTipoMonto = form.addField({
                        id: `custpage_idtipomonto`,
                        label: `ID Tipo MOnto`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    const dataParams = getParams();

                    if (!isEmpty(dataParams.idProcRenovacion))
                        custpage_idProcesoRenovacion.defaultValue = dataParams.idProcRenovacion;

                    if (!isEmpty(dataParams.idProcRefinanciacion))
                        custpage_idProcesoRefinanciacion.defaultValue = dataParams.idProcRefinanciacion;

                    if (!isEmpty(dataParams.idProcPorcentaje))
                        custpage_idTipoPorcentaje.defaultValue = dataParams.idProcPorcentaje;

                    if (!isEmpty(dataParams.idProcMonto))
                        custpage_idTipoMonto.defaultValue = dataParams.idProcMonto;

                    form.addTab({
                        id: `custpage_tabletras`,
                        label: `Listado Letras`
                    });

                    form.addSubtab({
                        id: `custpage_subtabletras`,
                        label: `Letras`,
                        tab: `custpage_tabletras`
                    });

                    let sublistFacturas = form.addSublist({
                        id: `custpage_sublistletras`,
                        type: serverWidget.SublistType.INLINEEDITOR,
                        label: `Letras`,
                        tab: `custpage_subtabletras`
                    });

                    sublistFacturas.addField({
                        id: `custrecord_id`,
                        label: `ID`,
                        type: serverWidget.FieldType.INTEGER
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    sublistFacturas.addField({
                        id: `custrecord_checkbox`,
                        label: `SELECCIONAR`,
                        type: serverWidget.FieldType.CHECKBOX
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.ENTRY
                    });

                    sublistFacturas.addField({
                        id: `custrecord_tranid`,
                        label: `REF`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    }).isMandatory = true;

                    sublistFacturas.addField({
                        id: `custrecord_date`,
                        label: `FECHA`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_letras`,
                        label: `LETRA(S) RELACIONADA(S)`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_recordtype`,
                        label: `RECTYPE`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    sublistFacturas.addField({
                        id: `custrecord_letra_ret`,
                        label: `RETENCION/LETRA?`,
                        type: serverWidget.FieldType.CHECKBOX
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_pendingamount`,
                        label: `IMPORTE PENDIENTE`,
                        type: serverWidget.FieldType.CURRENCY
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_monto_ret`,
                        label: `RETENCION`,
                        type: serverWidget.FieldType.CURRENCY
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_monto_disp`,
                        label: `IMPORTE DISPONIBLE`,
                        type: serverWidget.FieldType.CURRENCY
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_prov_descuento`,
                        label: `Originada Desde Letra En Descuento`,
                        type: serverWidget.FieldType.CHECKBOX
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    log.audit(proceso, `FIN`);
                }
            }
            catch (e) {
                log.error(proceso, `Excepcion en beforeload - Detalles ${JSON.stringify(e)}`);
            }
        }

        /**
         * Function definition to be triggered before record is loaded.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type
         * @Since 2015.2
         */
        function beforeSubmit(scriptContext) {

        }

        /**
         * Function definition to be triggered before record is loaded.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type
         * @Since 2015.2
         */
        function afterSubmit(scriptContext) {

        }

        let isEmpty = (value) => {

            if (value === ``) {
                return true;
            }

            if (value === null) {
                return true;
            }

            if (value === undefined) {
                return true;
            }

            if (value === `undefined`) {
                return true;
            }

            if (value === `null`) {
                return true;
            }

            return false;
        }

        let getParams = () => {

            let response = { error: false, mensaje: '', contextocrear: '', contextomodificar: '' };

            try {
                let currScript = runtime.getCurrentScript();
                response.idProcRefinanciacion = currScript.getParameter('custscript_ptly_letra_ren_ref_ue_1');
                response.idProcRenovacion = currScript.getParameter('custscript_ptly_letra_ren_ref_ue_2');
                response.idProcPorcentaje = currScript.getParameter('custscript_ptly_letra_ren_ref_ue_3');
                response.idProcMonto = currScript.getParameter('custscript_ptly_letra_ren_ref_ue_4');
            } catch (e) {
                response.error = true;
                response.mensaje = "Netsuite Error - Excepción: " + e.message;
            }

            return response;
        }

        return {
            beforeLoad: beforeLoad
        };

    });
