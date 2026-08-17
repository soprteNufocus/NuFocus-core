/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 *@NModuleScope SameAccount
 */
/*
 *  Author: Partnersly SA
 *  Date: May 2024
 *  Details:
 */
define([`N/ui/serverWidget`], function (serverWidget) {

    function beforeLoad(context) {

        const proceso = `PTLY - Factura Negociable Functions (UE)`;

        if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.EDIT || context.type == context.UserEventType.COPY) {

            log.debug(proceso, `INICIO`);

            try {

                const newRecord = context.newRecord;
                const recId = newRecord.id;
                log.debug(proceso, `20. recId: ${recId} | Record: ${JSON.stringify(newRecord)}`);

                if (!isEmpty(newRecord)) {

                    let form = context.form;
                    form.clientScriptModulePath = `./NS - Factura Negociable Functions (CL).js`;
                    log.debug(proceso, `25. recId: ${recId} | Form: ${JSON.stringify(form)}`);

                    if (!isEmpty(form)) {

                        form.addButton({
                            id: `custpage_call_search_invoices`,
                            label: `Buscar Facturas`,
                            functionName: `buscarInvoices()`
                        });

                        form.addButton({
                            id: `custpage_add_invoices`,
                            label: `Factura Negociable`,
                            functionName: `agregarInvoices()`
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
                            label: `Seleccionar Facturas`,
                            tab: `custpage_subtabfacturas`
                        });

                        sublistFacturas.addField({
                            id: `custrecord_sublistfacturas_checkbox`,
                            label: `Seleccionar`,
                            type: serverWidget.FieldType.CHECKBOX
                        })

                        let invoiceLine = sublistFacturas.addField({
                            id: `custrecord_sublistfacturas_docnumber`,
                            label: `Factura`,
                            type: serverWidget.FieldType.SELECT,
                            source: `invoice`
                        }).updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.DISABLED
                        });

                        invoiceLine.isMandatory = true;

                        sublistFacturas.addField({
                            id: `custrecord_sublistfacturas_id`,
                            label: `ID`,
                            type: serverWidget.FieldType.TEXT
                        }).updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.DISABLED
                        });

                        sublistFacturas.addField({
                            id: `custrecord_sublistfacturas_retencion`,
                            label: `Retencion %`,
                            type: serverWidget.FieldType.PERCENT
                        }).updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.DISABLED
                        });

                        sublistFacturas.addField({
                            id: `custrecord_sublistfacturas_monto_pend`,
                            label: `Monto Pendiente`,
                            type: serverWidget.FieldType.CURRENCY
                        }).updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.DISABLED
                        });

                        sublistFacturas.addField({
                            id: `custrecord_sublistfacturas_monto_ret`,
                            label: `Monto Retencion`,
                            type: serverWidget.FieldType.CURRENCY
                        }).updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.DISABLED
                        });

                        sublistFacturas.addField({
                            id: `custrecord_sublistfacturas_monto_disp`,
                            label: `Monto Disponible`,
                            type: serverWidget.FieldType.CURRENCY
                        }).updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.DISABLED
                        });

                    }
                }
            }
            catch (e) {
                log.error(proceso, `Error: ${e.message}`);
            }

            log.debug(proceso, `FIN`);
        }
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

    return {
        beforeLoad: beforeLoad
    }
});
