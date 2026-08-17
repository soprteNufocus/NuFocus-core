function customizeGlImpact(transactionRecord, standardLines, customLines, book) {

    try {

        if (validarFeature(3)) {
            var blnAccount = true;
            //validacion del created from
            var recordType = transactionRecord.getRecordType();
            var createdFrom = transactionRecord.getFieldValue('createdfrom');
            var exchangerate = transactionRecord.getFieldValue('exchangerate');
            //var internalid = transactionRecord.getFieldValue('id');
            //nlapiLogExecution('ERROR', 'internalid', internalid);
            var bln = false;
            var context = nlapiGetContext();
            var featUnreceivedBills = context.getPreference('UNRECEIVEDBILLS');
            nlapiLogExecution('ERROR', 'featUnreceivedBills', featUnreceivedBills);
            //nlapiLogExecution('ERROR', 'recordType - createdFrom', recordType + ' - ' + createdFrom);
            switch (recordType) {
                case 'itemreceipt':
                    if (createdFrom != '' && createdFrom != null) {
                        var typeCreatedFrom = nlapiLookupField('transaction', createdFrom, ['recordtype']);
                        typeCreatedFrom = typeCreatedFrom.recordtype;
                        if (typeCreatedFrom == 'purchaseorder' && (featUnreceivedBills == false || featUnreceivedBills == 'F')) {
                            bln = true;
                        }
                    }
                    break;
                case 'vendorbill':
                    var purchaseOrder = transactionRecord.getLineItemCount('purchaseorders');
                    //nlapiLogExecution('error', 'purchaseOrder', purchaseOrder);
                    if (purchaseOrder <= 0 || purchaseOrder == null || (purchaseOrder > 0 && (featUnreceivedBills == true || featUnreceivedBills == 'T'))) {
                        bln = true;
                    }
                    break;
                case 'itemfulfillment':
                    blnAccount = false;
                    if (createdFrom != '' && createdFrom != null) {
                        var typeCreatedFrom = nlapiLookupField('transaction', createdFrom, ['recordtype']);
                        typeCreatedFrom = typeCreatedFrom.recordtype;
                        if (typeCreatedFrom == 'vendorreturnauthorization') {
                            bln = true;
                        }
                    }
                    break;
                case 'vendorcredit':
                    blnAccount = false;
                    if (createdFrom == '' || createdFrom == null) {
                        bln = true;
                    } else {
                        var typeCreatedFrom = nlapiLookupField('transaction', createdFrom, ['recordtype']);
                        typeCreatedFrom = typeCreatedFrom.recordtype;
                        if (typeCreatedFrom == 'vendorbill') {
                            bln = true;
                        }
                    }
                    break;
            }

            if (!bln) {
                return true;
            }

            var array_SinOrdenar = new Array();

            // For items
            var nItems = transactionRecord.getLineItemCount('item');
            for (var i = 1; i <= nItems; i++) {
                var idItem = transactionRecord.getLineItemValue('item', 'item', i);
                var itemInv = nlapiLookupField('item', idItem, ['custitem_ns_pe_inv_usa_6061', 'custitem_ns_pe_purchase_acc_60', 'custitem_ns_pe_variat_acc_61']);
                var account1 = ''; // Debito
                var account2 = ''; // Credito
                if (blnAccount) { // Item Receipt o Vendor Bill
                    var landedCostId = transactionRecord.getLineItemValue('item', 'landedcostcategory', i);
                    if (recordType == 'vendorbill' && landedCostId && (featUnreceivedBills == true || featUnreceivedBills == 'T')) {
                        var landedCostAccount = nlapiLookupField('costcategory', landedCostId, ['account']);
                        account1 = landedCostAccount.account;
                    } else {
                        account1 = itemInv.custitem_ns_pe_purchase_acc_60;
                    }
                    account2 = itemInv.custitem_ns_pe_variat_acc_61;
                } else { // Item Fulfillment y Vendor Credit
                    account1 = itemInv.custitem_ns_pe_variat_acc_61;
                    account2 = itemInv.custitem_ns_pe_purchase_acc_60;
                }

                if (itemInv.custitem_ns_pe_inv_usa_6061 == 'T' && (account1 != null && account1 != '') && (account2 != null && account2 != '')) {

                    var rate = transactionRecord.getLineItemValue('item', 'rate', i);
                    var quantity = transactionRecord.getLineItemValue('item', 'quantity', i);
                    var amount = parseFloat(rate) * parseFloat(quantity) * parseFloat(exchangerate);

                    var department = transactionRecord.getLineItemValue('item', 'department', i);
                    var _class = transactionRecord.getLineItemValue('item', 'class', i);
                    var location = transactionRecord.getLineItemValue('item', 'location', i);

                    var array_Details = new Array();
                    array_Details[0] = account1;
                    array_Details[1] = account2;
                    array_Details[2] = department;
                    array_Details[3] = _class;
                    array_Details[4] = location;
                    array_Details[5] = idItem;
                    array_Details[6] = parseFloat(amount);

                    array_SinOrdenar.push(array_Details);
                }
            }

            //nlapiLogExecution('ERROR', 'array_SinOrdenar', array_SinOrdenar);

            // Existen Items de Consumo
            if (array_SinOrdenar.length != 0) {

                var array_Ordenado = new Array();
                array_Ordenado = array_SinOrdenar.sort();
                //nlapiLogExecution('ERROR', 'array_Ordenado', array_Ordenado);

                for (var i = 0; i < array_Ordenado.length; i++) {
                    var amount = parseFloat(array_Ordenado[i][6]);
                    var memo = "ID: " + array_Ordenado[i][5];

                    for (var j = (i + 1); j < array_Ordenado.length; j++) {

                        if (array_Ordenado[i][0] == array_Ordenado[j][0] && array_Ordenado[i][1] == array_Ordenado[j][1] && array_Ordenado[i][2] == array_Ordenado[j][2] && array_Ordenado[i][3] == array_Ordenado[j][3] && array_Ordenado[i][4] == array_Ordenado[j][4]) {
                            amount = parseFloat(amount) + parseFloat(array_Ordenado[j][6]);
                            memo = memo + ', ' + array_Ordenado[j][5];
                            i = j;
                        } else {
                            i = j - 1;
                            break;
                        }
                    }
                    //If rate * quantity greater than zero
                    if (Number(amount) > 0) {

                        //Add new debit line
                        var debitLine = customLines.addNewLine();
                        debitLine.setAccountId(parseInt(array_Ordenado[i][0]));
                        debitLine.setDebitAmount(parseFloat(amount));
                        debitLine.setMemo(memo);
                        if (array_Ordenado[i][2] != '' && array_Ordenado[i][2] != null) {
                            debitLine.setDepartmentId(parseInt(array_Ordenado[i][2]));
                        }
                        if (array_Ordenado[i][3] != '' && array_Ordenado[i][3] != null) {
                            debitLine.setClassId(parseInt(array_Ordenado[i][3]));
                        }
                        if (array_Ordenado[i][4] != '' && array_Ordenado[i][4] != null) {
                            debitLine.setLocationId(parseInt(array_Ordenado[i][4]));
                        }

                        //Add new credit line
                        var creditLine = customLines.addNewLine();
                        //credit goes to 61 when is a bill
                        creditLine.setAccountId(parseInt(array_Ordenado[i][1]));
                        creditLine.setCreditAmount(parseFloat(amount));
                        creditLine.setMemo(memo);
                        if (array_Ordenado[i][2] != '' && array_Ordenado[i][2] != null) {
                            creditLine.setDepartmentId(parseInt(array_Ordenado[i][2]));
                        }
                        if (array_Ordenado[i][3] != '' && array_Ordenado[i][3] != null) {
                            creditLine.setClassId(parseInt(array_Ordenado[i][3]));
                        }
                        if (array_Ordenado[i][4] != '' && array_Ordenado[i][4] != null) {
                            creditLine.setLocationId(parseInt(array_Ordenado[i][4]));
                        }
                    }
                }
            }

            return true;

        }

    } catch (e) {
        nlapiLogExecution('ERROR', 'NS - error - customizeGlImpact', e);
    }

    return true;

}

function validarFeature(idFeature) {

    try {

        var filtros = new Array();
        filtros[0] = new nlobjSearchFilter('isinactive', null, 'is', 'F');
        filtros[1] = new nlobjSearchFilter('internalid', null, 'is', idFeature);
        filtros[2] = new nlobjSearchFilter('custrecord_feature_state', null, 'is', 'T');

        var searchFeatures = nlapiSearchRecord('customrecord_ns_features', null, filtros, 'internalid');

        //nlapiLogExecution('error', 'searchFeatures', searchFeatures);
        if (searchFeatures != null && searchFeatures != '') {
            if (searchFeatures.length > 0) {
                return true;
            }
        }

    } catch (e) {
        nlapiLogExecution('ERROR', 'NS - error - validarFeature', e);
    }

    return false;
}