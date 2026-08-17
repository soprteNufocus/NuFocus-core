/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
 ||   This script for customer center (Time)                     ||
 ||                                                              ||
 ||  File Name: NS_Consig_PI.js                                  ||
 ||                                                              ||
  \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
function customizeGlImpact(transactionRecord, standardLines, customLines, book) {
    try {

        var countStandard = standardLines.getCount();
        nlapiLogExecution("DEBUG", "countStandard", countStandard);
        var is_consig = transactionRecord.getFieldValue('custbody_ns_consignacion');
        nlapiLogExecution("DEBUG", "typeof", typeof is_consig);
        if (is_consig == true || is_consig == 'T') {
            var recordType = transactionRecord.getRecordType();
            nlapiLogExecution("DEBUG", "recordType", recordType);
            if (recordType == 'itemfulfillment') {
                // Sales Order Data
                var created_from = transactionRecord.getFieldValue('createdfrom');
                var so_record = nlapiLoadRecord('salesorder', created_from);
                var soItemCount = so_record.getLineItemCount("item");
            } /*else if (recordType == 'itemreceipt') {
                var created_from = transactionRecord.getFieldValue('createdfrom');
                var po_record = nlapiLoadRecord('purchaseorder', created_from);
                //var soItemCount = po_record.getLineItemCount("item");
            }*/

            for (var i = 0; i < countStandard; i++) {
                //const element = array[i];
                var acumulado = 0;
                var currLine = standardLines.getLine(i);
                nlapiLogExecution("DEBUG", "ID", i);
                if (Number(currLine.getCreditAmount()) > 0 || Number(currLine.getDebitAmount()) > 0) {

                    if (recordType == 'itemfulfillment') {

                        nlapiLogExecution('DEBUG', "currLine.getAccountId()", currLine.getAccountId());

                        nlapiLogExecution('DEBUG', "Number(currLine.getCreditAmount())", Number(currLine.getCreditAmount()));

                        nlapiLogExecution('DEBUG', "Number(currLine.getDebitAmount())", Number(currLine.getDebitAmount()));

                        if (Number(currLine.getCreditAmount()) > 0) {
                            for (var j = 1; j <= soItemCount; j++) {
                                var itemID = so_record.getLineItemValue('item', 'item', j);
                                var itype = so_record.getLineItemValue('item', 'itemtype', j); // Get the item type
                                nlapiLogExecution('DEBUG', "itype_cred", itype);
                                switch (itype) {
                                    case 'InvtPart':
                                        recordtype = 'inventoryitem';
                                        break;
                                    case 'NonInvtPart':
                                        recordtype = 'noninventoryitem';
                                        break;
                                    case 'Service':
                                        recordtype = 'serviceitem';
                                        break;
                                    case 'Assembly':
                                        recordtype = 'assemblyitem';
                                        break;

                                    case 'GiftCert':
                                        recordtype = 'giftcertificateitem';
                                        break;
                                    default:
                                }

                                var item_record = nlapiLoadRecord(recordtype, itemID);
                                nlapiLogExecution('DEBUG', 'item_record', item_record);
                                var cogsaccountTemp = item_record.getFieldValue('cogsaccount');
                                var assetaccountTemp = item_record.getFieldValue('assetaccount');

                                nlapiLogExecution('DEBUG', 'cogsaccountTemp', cogsaccountTemp);
                                nlapiLogExecution('DEBUG', 'assetaccountTemp', assetaccountTemp);
                                nlapiLogExecution('DEBUG', 'accountid', currLine.getAccountId());

                                nlapiLogExecution('DEBUG', 'comparar cuentas', currLine.getAccountId() == assetaccountTemp);
                                if (currLine.getAccountId() == assetaccountTemp) {
                                    acumulado = acumulado + Number(so_record.getLineItemValue('item', 'grossamt', j));
                                }
                            }

                            nlapiLogExecution('DEBUG', 'acumulado - credit', acumulado + " - " + currLine.getCreditAmount());

                            if (acumulado != currLine.getCreditAmount()) {
                                var newLine = customLines.addNewLine();
                                newLine.setDebitAmount(currLine.getCreditAmount());
                                newLine.setAccountId(currLine.getAccountId());
                                if (currLine.getClassId() > 0) {
                                    newLine.setClassId(currLine.getClassId());
                                }
                                if (currLine.getDepartmentId() > 0) {
                                    newLine.setDepartmentId(currLine.getDepartmentId());
                                }
                                if (currLine.getEntityId() > 0) {
                                    newLine.setEntityId(currLine.getEntityId());
                                }
                                if (currLine.getLocationId() > 0) {
                                    newLine.setLocationId(currLine.getLocationId());
                                }
                                newLine.setMemo("Suite-GL");

                                var newLine = customLines.addNewLine();
                                newLine.setCreditAmount(acumulado);
                                newLine.setAccountId(currLine.getAccountId());
                                if (currLine.getClassId() > 0) {
                                    newLine.setClassId(currLine.getClassId());
                                }
                                if (currLine.getDepartmentId() > 0) {
                                    newLine.setDepartmentId(currLine.getDepartmentId());
                                }
                                if (currLine.getEntityId() > 0) {
                                    newLine.setEntityId(currLine.getEntityId());
                                }
                                if (currLine.getLocationId() > 0) {
                                    newLine.setLocationId(currLine.getLocationId());
                                }
                                newLine.setMemo("Suite-GL");
                            }
                        } else if (Number(currLine.getDebitAmount()) > 0) {
                            for (var j = 1; j <= soItemCount; j++) {
                                var itemID = so_record.getLineItemValue('item', 'item', j);
                                var itype = so_record.getLineItemValue('item', 'itemtype', j); // Get the item type
                                nlapiLogExecution('DEBUG', "itype_d", itype);
                                switch (itype) {
                                    case 'InvtPart':
                                        recordtype = 'inventoryitem';
                                        break;
                                    case 'NonInvtPart':
                                        recordtype = 'noninventoryitem';
                                        break;
                                    case 'Service':
                                        recordtype = 'serviceitem';
                                        break;
                                    case 'Assembly':
                                        recordtype = 'assemblyitem';
                                        break;

                                    case 'GiftCert':
                                        recordtype = 'giftcertificateitem';
                                        break;
                                    default:
                                }

                                /*var itemLookUp = nlapiLookupField(recordtype, itemID, ['cogsaccount', 'assetaccount']);
                                nlapiLogExecution('DEBUG', 'itemLookUp', itemLookUp);
                                var cogsaccountTemp = itemLookUp.cogsaccount;
                                var assetaccountTemp = itemLookUp.assetaccount;*/

                                var item_record = nlapiLoadRecord(recordtype, itemID);
                                nlapiLogExecution('DEBUG', 'item_record', item_record);
                                var cogsaccountTemp = item_record.getFieldValue('cogsaccount');
                                var assetaccountTemp = item_record.getFieldValue('assetaccount');

                                nlapiLogExecution('DEBUG', 'cogsaccountTemp', cogsaccountTemp);
                                nlapiLogExecution('DEBUG', 'assetaccountTemp', assetaccountTemp);
                                nlapiLogExecution('DEBUG', 'accountid', currLine.getAccountId());

                                nlapiLogExecution('DEBUG', 'comparar cuentas', currLine.getAccountId() == cogsaccountTemp);

                                if (currLine.getAccountId() == cogsaccountTemp) {
                                    acumulado = acumulado + Number(so_record.getLineItemValue('item', 'grossamt', j));
                                }
                            }

                            nlapiLogExecution('DEBUG', 'acumulado - debit', acumulado + " - " + currLine.getDebitAmount());

                            if (acumulado != currLine.getDebitAmount()) {
                                var newLine = customLines.addNewLine();
                                newLine.setCreditAmount(currLine.getDebitAmount());
                                newLine.setAccountId(currLine.getAccountId());
                                if (currLine.getClassId() > 0) {
                                    newLine.setClassId(currLine.getClassId());
                                }
                                if (currLine.getDepartmentId() > 0) {
                                    newLine.setDepartmentId(currLine.getDepartmentId());
                                }
                                if (currLine.getEntityId() > 0) {
                                    newLine.setEntityId(currLine.getEntityId());
                                }
                                if (currLine.getLocationId() > 0) {
                                    newLine.setLocationId(currLine.getLocationId());
                                }
                                newLine.setMemo("Suite-GL");

                                var newLine = customLines.addNewLine();
                                newLine.setDebitAmount(acumulado);
                                newLine.setAccountId(currLine.getAccountId());
                                if (currLine.getClassId() > 0) {
                                    newLine.setClassId(currLine.getClassId());
                                }
                                if (currLine.getDepartmentId() > 0) {
                                    newLine.setDepartmentId(currLine.getDepartmentId());
                                }
                                if (currLine.getEntityId() > 0) {
                                    newLine.setEntityId(currLine.getEntityId());
                                }
                                if (currLine.getLocationId() > 0) {
                                    newLine.setLocationId(currLine.getLocationId());
                                }
                                newLine.setMemo("Suite-GL");
                            }
                        }
                    } else if (recordType == 'itemreceipt') {
                        var item_id = i;
                        if ((i % 2) == 0) {
                            item_id++;
                        }
                        var itemID = transactionRecord.getLineItemValue('item', 'item', item_id);
                        var columnsitemLookUp = nlapiLookupField('item', itemID, ['custitem_ns_consignacion']);
                        var itemConsig = columnsitemLookUp.custitem_ns_consignacion;
                        nlapiLogExecution("DEBUG", "ID - field", itemID + " - " + itemConsig);
                        if (itemConsig == true || itemConsig == 'T') {

                            var newLine = customLines.addNewLine();
                            newLine.setAccountId(currLine.getAccountId());
                            if (currLine.getClassId() > 0) {
                                newLine.setClassId(currLine.getClassId());
                            }
                            if (currLine.getCreditAmount() > 0) {
                                //newLine.setCreditAmount(currLine.getCreditAmount());
                                newLine.setDebitAmount(currLine.getCreditAmount());
                            }
                            if (currLine.getDebitAmount() > 0) {
                                //newLine.setDebitAmount(currLine.getDebitAmount());
                                newLine.setCreditAmount(currLine.getDebitAmount());
                            }
                            if (currLine.getDepartmentId() > 0) {
                                newLine.setDepartmentId(currLine.getDepartmentId());
                            }
                            if (currLine.getEntityId() > 0) {
                                newLine.setEntityId(currLine.getEntityId());
                            }
                            if (currLine.getLocationId() > 0) {
                                newLine.setLocationId(currLine.getLocationId());
                            }
                            newLine.setMemo("Suite-GL");
                        }
                    } else if (recordType == 'vendorbill' && Number(currLine.getDebitAmount()) > 0 && (currLine.getMemo() + '') != 'VAT') {
                        var item_id = i;
                        if ((i % 2) == 0) {
                            item_id++;
                        }
                        var itemID = transactionRecord.getLineItemValue('item', 'item', item_id);
                        //nlapiLogExecution("DEBUG", "item_id", item_id);
                        var columnsitemLookUp = nlapiLookupField('item', itemID, ['custitem_ns_consignacion', 'assetaccount']);
                        var itemConsig = columnsitemLookUp.custitem_ns_consignacion;
                        var assetaccount = columnsitemLookUp.assetaccount;
                        //nlapiLogExecution("DEBUG", "ID - consig - asset", itemID + " - " + itemConsig + " - " + assetaccount);
                        if (itemConsig == true || itemConsig == 'T') {

                            //1
                            var newLine = customLines.addNewLine();
                            newLine.setAccountId(currLine.getAccountId());
                            if (currLine.getClassId() > 0) {
                                newLine.setClassId(currLine.getClassId());
                            }
                            if (currLine.getDebitAmount() > 0) {
                                //newLine.setCreditAmount(currLine.getCreditAmount());
                                newLine.setCreditAmount(currLine.getDebitAmount());
                            }
                            if (currLine.getDepartmentId() > 0) {
                                newLine.setDepartmentId(currLine.getDepartmentId());
                            }
                            if (currLine.getEntityId() > 0) {
                                newLine.setEntityId(currLine.getEntityId());
                            }
                            if (currLine.getLocationId() > 0) {
                                newLine.setLocationId(currLine.getLocationId());
                            }
                            newLine.setMemo("Suite-GL");

                            //2
                            nlapiLogExecution("DEBUG", "assetaccount", assetaccount);
                            var newLine = customLines.addNewLine();
                            newLine.setAccountId(Number(assetaccount));
                            if (currLine.getClassId() > 0) {
                                newLine.setClassId(currLine.getClassId());
                            }
                            if (currLine.getDebitAmount() > 0) {
                                //newLine.setDebitAmount(currLine.getDebitAmount());
                                newLine.setDebitAmount(currLine.getDebitAmount());
                            }
                            if (currLine.getDepartmentId() > 0) {
                                newLine.setDepartmentId(currLine.getDepartmentId());
                            }
                            if (currLine.getEntityId() > 0) {
                                newLine.setEntityId(currLine.getEntityId());
                            }
                            if (currLine.getLocationId() > 0) {
                                newLine.setLocationId(currLine.getLocationId());
                            }
                            newLine.setMemo("Suite-GL");
                        }
                    }
                }
            }
        }

        /*
                var taxamountInventory = 0;
                var taxamountNonInventory = 0;
        
                 for (var i = 1; i <= itemCount; i++) {
                    var itemID = transactionRecord.getLineItemValue('item', 'item', i);
        
                    var itemType = transactionRecord.getLineItemValue('item', 'itemtype', i);
        
                    var taxAmount = transactionRecord.getLineItemValue('item', 'tax1amt', i);
        
                    var columnsitemLookUp = nlapiLookupField('item', itemID, ['assetaccount', 'expenseaccount']);
        
                    var taxCodeID = transactionRecord.getLineItemValue('item', 'taxcode', i);
        
                    var creditAccount = GetPurchaseAccountFromTaxCode(taxCodeID);
        
                    if (itemType == 'InvtPart') {
                        var debitAccount = columnsitemLookUp.assetaccount;
        
                    } else if (itemType == 'NonInvtPart' || itemType == 'Service' || itemType == 'Expense') {
                        var debitAccount = columnsitemLookUp.expenseaccount;
                    }
        
                    var newLine = customLines.addNewLine();
                    newLine.setCreditAmount(taxAmount);
                    newLine.setAccountId(Number(creditAccount));
                    //newLine.setEntityId(entityId);
                    newLine.setMemo("PLUGIN COMPRAS");
        
                    var newLine = customLines.addNewLine();
                    newLine.setDebitAmount(taxAmount);
                    newLine.setAccountId(Number(debitAccount));
                    //newLine.setEntityId(entityId);
                    newLine.setMemo("PLUGIN COMPRAS");
                } */
    } catch (err) {
        nlapiLogExecution("ERROR", 'err', err);
    }





    /*var countStandard = standardLines.getCount();
    nlapiLogExecution("DEBUG", "Line Count", standardLines.getCount());

    for(var i = 0; i < countStandard; i++){
        var currLine = standardLines.getLine(i);
        nlapiLogExecution("DEBUG", "Account", currLine.getAccountId());
        nlapiLogExecution("DEBUG", "Item", currLine.getItemId());
        nlapiLogExecution("DEBUG", "Debit", currLine.getDebitAmount());
        nlapiLogExecution("DEBUG", "Credit", currLine.getCreditAmount());

    }
    //To get the entity from the standard line
    //var entityId = currLine.getEntityId();
    //To get the subsidiary which is chosen on the transaction  
    //var tranSubsidiary = transactionRecord.getFieldValue('subsidiary');
    //To get the record type of the transaction
    var recordType = transactionRecord.getRecordType();
    nlapiLogExecution("DEBUG", "recordType", recordType);
    //To get the custom field value which is on the transaction
    /*var commission = parseFloat(transactionRecord.getFieldValue('custbody_commission_total'));
    if (recordType == 'invoice') {
        if (commission > 0) {
            nlapiLogExecution("DEBUG", "commission", commission);
            //To add new custom line in the GL impact
            var newLine = customLines.addNewLine();
            //To set debit amount
            newLine.setDebitAmount(commission);
            //set debit account- commissions account - 140 is the internal id of the respective account
            newLine.setAccountId(140);
            newLine.setEntityId(entityId);
            newLine.setMemo("Commissions");
            //To add new custom line in the GL impact
            var newLine = customLines.addNewLine();
            //To set Credit amount
            newLine.setCreditAmount(commission);
            //set credit account- commission liability account - 120 is the internal id of the respective account
            newLine.setAccountId(120);
            newLine.setEntityId(entityId);
            newLine.setMemo("Commissions Liability");
        }
    }*/
}