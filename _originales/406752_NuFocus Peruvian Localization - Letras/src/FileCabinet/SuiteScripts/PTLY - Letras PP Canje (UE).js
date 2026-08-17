/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define([`N/ui/serverWidget`, `N/config`],

function(serverWidget, config) {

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

        const proceso = `PTLY - Letras PP Canje - beforeLoad`;
        try
        {
            if (scriptContext.type == `create` || scriptContext.type == `edit`)
            {
                log.audit(proceso, `INICIO - scriptContext: `);

                let form = scriptContext.form;

                form.clientScriptModulePath = `./PTLY - Letras PP Canje (CL)`;

                form.addButton({
                    id: `custpage_call_search`,
                    label: `Buscar Facturas`,
                    functionName: `buscarBills()`
                });

                form.addButton({
                    id: `custpage_call_cal`,
                    label: `Calcular Letra`,
                    functionName: `calcularLetras()`
                });

                form.addButton({
                    id: `custpage_call_upd`,
                    label: `Actualizar Importes Letras`,
                    functionName: `actualizarImporteLetras()`
                });

                form.addTab({
                    id: `custpage_tabfacturas`,
                    label: `Listado Facturas`
                });

                form.addSubtab({
                    id: `custpage_subtabfacturas`,
                    label: `Facturas Pendientes`,
                    tab: `custpage_tabfacturas`
                });

                let sublistFacturas = form.addSublist({
                    id: `custpage_sublistfacturas`,
                    type: serverWidget.SublistType.INLINEEDITOR,
                    label: `Facturas1`,
                    tab: `custpage_subtabfacturas`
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
                    label: `FACTURA`,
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
                    id: `custrecord_detraccion`,
                    label: `DETRACCION`,
                    type: serverWidget.FieldType.PERCENT
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.DISABLED
                });

                sublistFacturas.addField({
                    id: `custrecord_total_amount_soles`,
                    label: `MONTO TOTAL (SOLES)`,
                    type: serverWidget.FieldType.CURRENCY
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.HIDDEN
                });

                sublistFacturas.addField({
                    id: `custrecord_pendingamountsoles`,
                    label: `MONTO PENDIENTE (SOLES)`,
                    type: serverWidget.FieldType.FLOAT
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.HIDDEN
                });

                sublistFacturas.addField({
                    id: `custrecord_pendingamount`,
                    label: `MONTO PENDIENTE`,
                    type: serverWidget.FieldType.CURRENCY
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.DISABLED
                });

                sublistFacturas.addField({
                    id: `custrecord_monto_disp`,
                    label: `MONTO DISPONIBLE`,
                    type: serverWidget.FieldType.CURRENCY
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.DISABLED
                });

                sublistFacturas.addField({
                    id: `custrecord_monto_ret`,
                    label: `MONTO RETENCION`,
                    type: serverWidget.FieldType.CURRENCY
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.DISABLED
                });

                sublistFacturas.addField({
                    id: `custrecord_tc`,
                    label: `T.C`,
                    type: serverWidget.FieldType.FLOAT
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.HIDDEN
                });

                sublistFacturas.addField({
                    id: `custrecord_sub_ag_ret`,
                    label: `SUBSIDIARIA AG`,
                    type: serverWidget.FieldType.CHECKBOX
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.HIDDEN
                });

                sublistFacturas.addField({
                    id: `custrecord_prov_ag_ret`,
                    label: `PROVEEDOR AR`,
                    type: serverWidget.FieldType.CHECKBOX
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.HIDDEN
                });

                sublistFacturas.addField({
                    id: `custrecord_prov_bc`,
                    label: `PROVEEDOR BC`,
                    type: serverWidget.FieldType.CHECKBOX
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.HIDDEN
                });

                log.audit(proceso, `FIN`);
            }
        }
        catch(e)
        {
            log.error(proceso,`Excepcion en beforeload - Detalles ${JSON.stringify(e)}`);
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

    return {
        beforeLoad: beforeLoad
    };

});
